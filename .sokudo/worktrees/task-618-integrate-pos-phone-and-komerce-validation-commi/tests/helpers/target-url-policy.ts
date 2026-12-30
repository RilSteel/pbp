export type TargetUrlProfile = "non-destructive" | "destructive-ci";

export type TargetUrlPolicyResult =
  | { accepted: true }
  | { accepted: false; reason: string };

export function validateTargetUrl(
  input: string,
  profile: TargetUrlProfile,
): TargetUrlPolicyResult {
  if (profile !== "non-destructive" && profile !== "destructive-ci") {
    return { accepted: false, reason: "Unknown target profile." };
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return { accepted: false, reason: "Invalid PostgreSQL URL." };
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    return { accepted: false, reason: "PostgreSQL protocol required." };
  }

  const database = profile === "non-destructive" ? "fragrance_test" : "fragrance_ci_test";
  const schemeEnd = input.indexOf("://");
  const afterScheme = input.slice(schemeEnd + 3);
  const pathStart = afterScheme.search(/[/?#]/);
  const authority = afterScheme.slice(0, pathStart);
  const hostAndPort = authority.slice(authority.lastIndexOf("@") + 1);
  const pathAndQuery = afterScheme.slice(pathStart);
  const parsedCredentials = parsed.username || parsed.password
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ""}@`
    : "";
  const parsedAuthority = `${parsedCredentials}${parsed.host}`;

  if (
    schemeEnd < 0 ||
    pathStart < 0 ||
    /\s/.test(input) ||
    input.includes("#") ||
    parsed.hostname !== "127.0.0.1" ||
    parsed.port !== "5544" ||
    parsed.pathname !== `/${database}` ||
    (parsed.search !== "" && parsed.search !== "?schema=public") ||
    parsed.hash !== "" ||
    authority !== parsedAuthority ||
    hostAndPort !== "127.0.0.1:5544" ||
    (pathAndQuery !== `/${database}` &&
      pathAndQuery !== `/${database}?schema=public`)
  ) {
    return { accepted: false, reason: "Target is not approved for this profile." };
  }

  return { accepted: true };
}
