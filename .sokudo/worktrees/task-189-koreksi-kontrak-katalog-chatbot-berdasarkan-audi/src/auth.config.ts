import type { NextAuthConfig } from "next-auth";


export const SESSION_STRATEGY = "jwt" as const;
export const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;

export const authConfig = {
  session: {
    strategy: SESSION_STRATEGY,
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: "/login",
  },
} satisfies Pick<NextAuthConfig, "session" | "pages">;

