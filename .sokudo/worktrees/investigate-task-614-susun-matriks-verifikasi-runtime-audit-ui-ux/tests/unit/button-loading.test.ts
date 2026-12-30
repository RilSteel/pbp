import { createElement, createRef, type ComponentProps, type ReactElement, type Ref } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Button from "@/components/ui/Button";

type ButtonElement = ReactElement<Record<string, unknown>>;
type ButtonRenderer = {
  render: (props: ComponentProps<typeof Button>, ref: Ref<HTMLButtonElement>) => ButtonElement;
};
const DIMENSIONED_DISPLAY_CLASS = /(?:^|\s)(?:block|inline-block|flex|inline-flex|grid|inline-grid|flow-root)(?:\s|$)/u;

function renderButton(props: ComponentProps<typeof Button>) {
  return renderToStaticMarkup(createElement(Button, props));
}

describe("Button loading contract", () => {
  it("keeps the native button root, forwarded ref, type, handler, and custom classes", () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    const element = (Button as unknown as ButtonRenderer).render({
      children: "Simpan",
      type: "submit",
      size: "sm",
      className: "kelas-uji",
      onClick,
    }, ref);

    expect(Button).toHaveProperty("$$typeof", Symbol.for("react.forward_ref"));
    expect(element.type).toBe("button");
    expect(element.props.ref).toBe(ref);
    expect(element.props.type).toBe("submit");
    expect(element.props.onClick).toBe(onClick);
    expect(element.props.className).toContain("kelas-uji");
    expect(element.props.className).toContain("button-interaction");
    expect(element.props.className).toEqual(expect.stringMatching(DIMENSIONED_DISPLAY_CLASS));
  });

  it("renders normal children directly without a loading wrapper", () => {
    const markup = renderButton({ children: "Simpan", disabled: false });

    expect(markup).toMatch(/^<button[^>]*>Simpan<\/button>$/u);
    expect(markup).toContain('aria-busy="false"');
    expect(markup).not.toContain('disabled=""');
  });

  it.each([true, "true", false, "false"] as const)(
    "preserves an explicit non-loading aria-busy value of %s",
    (ariaBusy) => {
      const markup = renderButton({ children: "Sinkronisasi", "aria-busy": ariaBusy });

      expect(markup).toContain(`aria-busy="${String(ariaBusy)}"`);
    },
  );

  it("keeps the label as the accessible sizing layer while showing a reduced-motion-safe spinner", () => {
    const markup = renderButton({
      children: "Simpan perubahan",
      isLoading: true,
      "aria-busy": false,
    });

    expect(markup).toContain('disabled=""');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('class="relative inline-grid"');
    expect(markup).toContain('class="opacity-0"');
    expect(markup).toContain(">Simpan perubahan</span>");
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('class="absolute inset-0 flex items-center justify-center"');
    expect(markup).toContain("animate-spin");
    expect(markup).toContain("motion-reduce:animate-none");
    expect(markup).not.toContain("...");
  });

  it("keeps asChild as a single non-button child without native loading semantics", () => {
    const element = (Button as unknown as ButtonRenderer).render({
      asChild: true,
      isLoading: true,
      disabled: true,
      size: "sm",
      className: "kelas-tautan",
      children: createElement("a", { href: "/tujuan" }, "Lanjut"),
    }, null);
    const markup = renderToStaticMarkup(element);

    expect(markup).toMatch(/^<a[^>]*href="\/tujuan"[^>]*>Lanjut<\/a>$/u);
    expect(markup).toContain("kelas-tautan");
    expect(markup).toContain("button-interaction");
    expect(markup).not.toContain("<button");
    expect(markup).not.toContain("aria-busy");
    expect(markup).not.toContain(' disabled=""');
    expect(markup).not.toContain("animate-spin");
    expect(element.props.className).toEqual(expect.stringMatching(DIMENSIONED_DISPLAY_CLASS));
  });
});
