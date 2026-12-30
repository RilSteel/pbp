import {
  Children,
  isValidElement,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  click: undefined as (() => void) | undefined,
  session: {
    status: "authenticated",
    data: { user: { id: "user-1" } },
    update: vi.fn(),
  },
  widgetLoading: false,
  options: undefined as { folder?: string; publicId?: string } | undefined,
  state: [] as unknown[],
  cursor: 0,
  fetch: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      const index = mocks.cursor++;
      if (!(index in mocks.state)) {
        mocks.state[index] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      return [
        mocks.state[index] as T,
        (next: T | ((current: T) => T)) => {
          mocks.state[index] = typeof next === "function"
            ? (next as (current: T) => T)(mocks.state[index] as T)
            : next;
        },
      ];
    },
  };
});
vi.mock("next-auth/react", () => ({ useSession: () => mocks.session }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next-cloudinary", () => ({
  CldUploadWidget: ({ children, options }: {
    children: (props: { open: () => void; isLoading: boolean }) => ReactElement<{ onClick?: () => void }>;
    options: { folder?: string; publicId?: string };
  }) => {
    mocks.options = options;
    const button = children({ open: mocks.open, isLoading: mocks.widgetLoading });
    mocks.click = button.props.onClick;
    return button;
  },
}));

import ProfileForm from "@/components/profile/ProfileForm";

type FormProps = {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
};

type InputProps = {
  id?: string;
  value?: string;
  disabled?: boolean;
  maxLength?: number;
  type?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

const defaultProps: {
  initialName: string;
  initialImage: string | null;
  initialWebsite: string | null;
  email: string | null;
} = {
  initialName: "User",
  initialImage: null,
  initialWebsite: null,
  email: "user@example.test",
};

function findElement(
  node: ReactNode,
  predicate: (element: ReactElement) => boolean,
): ReactElement | undefined {
  if (!isValidElement(node)) return undefined;
  if (predicate(node)) return node;

  const children = Children.toArray((node.props as { children?: ReactNode }).children);
  for (const child of children) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
  return undefined;
}

function renderForm(props = defaultProps) {
  mocks.cursor = 0;
  const tree = ProfileForm(props);
  const form = tree as ReactElement<FormProps>;
  const input = (id: string) => {
    const element = findElement(tree, (candidate) =>
      candidate.type === "input" && (candidate.props as InputProps).id === id,
    );
    if (!element) throw new Error("Input " + id + " tidak ditemukan.");
    return element as ReactElement<InputProps>;
  };

  return {
    input,
    markup: renderToStaticMarkup(tree),
    submit: form.props.onSubmit,
  };
}

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

function changeWebsite(value: string, props = defaultProps) {
  const website = renderForm(props).input("profile-website");
  website.props.onChange?.({ target: { value } } as ChangeEvent<HTMLInputElement>);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.click = undefined;
  mocks.options = undefined;
  mocks.session.status = "authenticated";
  mocks.widgetLoading = false;
  mocks.state = [];
  mocks.cursor = 0;
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ name: "User", image: null, website: null })));
  vi.stubGlobal("fetch", mocks.fetch);
  vi.stubGlobal("setTimeout", vi.fn());
});

afterEach(() => vi.unstubAllGlobals());

describe("profile upload control (SSR and widget mock)", () => {
  it("wires the photo button click to the widget's open callback", () => {
    const markup = renderForm().markup;
    expect(markup).toContain("Ganti Foto");
    expect(mocks.click).toBeTypeOf("function");
    mocks.click?.();
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith();
    expect(markup).toMatch(/type="button"/);
    expect(mocks.options).toMatchObject({ folder: "vie-fragrance/profiles/user-1", publicId: "avatar" });
  });

  it.each(["unauthenticated", "loading"])("hides the upload control when session status is %s", (status) => {
    mocks.session.status = status;
    expect(renderForm().markup).not.toContain("Ganti Foto");
    expect(mocks.options).toBeUndefined();
  });

  it("disables the control while the widget loads", () => {
    mocks.widgetLoading = true;
    expect(renderForm().markup).toMatch(/<button[^>]*disabled=""[^>]*>Memuat/u);
  });
});

describe("profile website field", () => {
  it("renders the database value with matching client boundaries and keeps email disabled", () => {
    const props = { ...defaultProps, initialWebsite: "https://profil.example.test" };
    const form = renderForm(props);
    const website = form.input("profile-website").props;
    const email = form.input("profile-email").props;

    expect(website.value).toBe("https://profil.example.test");
    expect(website.type).toBe("url");
    expect(website.maxLength).toBe(200);
    expect(email.disabled).toBe(true);
  });

  it("omits an unchanged website from the update payload", async () => {
    const props = { ...defaultProps, initialWebsite: "https://profil.example.test" };

    await renderForm(props).submit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "User" }),
    });
  });

  it("sends a changed website", async () => {
    const props = { ...defaultProps, initialWebsite: "https://profil.example.test" };
    changeWebsite("http://baru.example.test/profil", props);

    await renderForm(props).submit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "User", website: "http://baru.example.test/profil" }),
    });
  });

  it("sends null when an existing website is cleared", async () => {
    const props = { ...defaultProps, initialWebsite: "https://profil.example.test" };
    changeWebsite("", props);

    await renderForm(props).submit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "User", website: null }),
    });
  });

  it.each(["http://example.test", "https://example.test/path"])(
    "accepts website protocol %s",
    async (website) => {
      changeWebsite(website);
      await renderForm().submit(submitEvent());
      expect(mocks.fetch).toHaveBeenCalledOnce();
    },
  );

  it("accepts a 200-character website", async () => {
    const prefix = "https://example.test/";
    const website = prefix + "a".repeat(200 - prefix.length);
    changeWebsite(website);

    await renderForm().submit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledOnce();
  });

  it.each([
    "ftp://example.test",
    "mailto:user@example.test",
    "https://",
    "https://example.test/" + "a".repeat(201 - "https://example.test/".length),
  ])("rejects invalid website %s before fetch", async (website) => {
    changeWebsite(website);

    await renderForm().submit(submitEvent());

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(renderForm().markup).toContain("Website harus URL http/https yang valid.");
  });

  it("shows success feedback and refreshes session data after saving", async () => {
    await renderForm().submit(submitEvent());

    expect(mocks.session.update).toHaveBeenCalledExactlyOnceWith();
    expect(mocks.refresh).toHaveBeenCalledExactlyOnceWith();
    expect(renderForm().markup).toContain("Tersimpan!");
  });

  it("shows the server error message", async () => {
    mocks.fetch.mockResolvedValue(new Response(
      JSON.stringify({ error: "Website ditolak server." }),
      { status: 400 },
    ));

    await renderForm().submit(submitEvent());

    expect(renderForm().markup).toContain("Website ditolak server.");
  });

});
