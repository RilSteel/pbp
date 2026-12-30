import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { authorizeCredentials, resolveJwtToken, resolveSession } from "@/lib/auth-callbacks";
import { authConfig } from "@/auth.config";
import { getAuthProviders } from "@/lib/auth-providers";
void resolveJwtToken;
import { createLogger } from "@/lib/logger";
import { classifyAuthorizeError, maskAuthErrorMessage } from "@/lib/auth-error";
import { normalizeSessionVersion, isSessionVersionValid } from "@/lib/session-version";
import { createHash } from "node:crypto";

const authLogger = createLogger("auth");

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  const [name, ...rest] = (domain ?? "").split(".");
  if (!local || !name || rest.length === 0) return "***";
  return `${local[0]}***@${name[0]}***.${rest.join(".")}`;
}

function maskAuthIdentifier(token: { sub?: string; email?: unknown }): string {
  if (typeof token.sub === "string" && token.sub.length > 0) {
    return `sub:sha256:${createHash("sha256").update(token.sub).digest("hex").slice(0, 16)}`;
  }
  return typeof token.email === "string" && token.email.includes("@")
    ? maskEmail(token.email)
    : "sub:***";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    ...getAuthProviders(),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          return await authorizeCredentials(credentials);
        } catch (e: unknown) {
          authLogger.error("[auth][error]", {
            code: classifyAuthorizeError(e),
            provider: "credentials",
            route: "/api/auth/callback/credentials",
            messageMasked: maskAuthErrorMessage(e instanceof Error ? e.message : String(e)),
            error: e,
          });
          return null;
        }
      },
    }),
  ],
  session: authConfig.session,
  callbacks: {
    async signIn({ account }) {
      try {
        if (account?.provider === "google") {
          if (!process.env.AUTH_GOOGLE_ID || !process.env.AUTH_GOOGLE_SECRET) {
            authLogger.error("login Google ditolak: konfigurasi tidak lengkap", {
              provider: "google",
              code: "google_config_mismatch",
            });
            return "/login?error=OAuthCallback";
          }
        }
        return true;
      } catch (error) {
        authLogger.error("signIn callback gagal", {
          provider: account?.provider ?? "unknown",
          code: "google_callback_failed",
          error,
        });
        return "/login?error=OAuthCallback";
      }
    },
    async jwt({ token, user }) {
      if (user) {
        try {
          const loginDb = user.id
            ? await prisma.user.findUnique({
                where: { id: user.id },
                select: { role: true, sessionVersion: true },
              })
            : null;
          token.role =
            loginDb?.role ?? (user as { role?: string }).role ?? "user";
          const raw =
            loginDb?.sessionVersion ?? (user as { sessionVersion?: unknown }).sessionVersion;
          if (raw === null || raw === undefined) {
            authLogger.warn("sessionVersion login null — fallback 0", { userId: user.id });
          }
          token.sessionVersion = normalizeSessionVersion(raw);
          token.roleFetchedAt = Date.now();
          return token;
        } catch (e: unknown) {
          authLogger.error("[auth][error]", {
            code: "jwt_refresh_failed",
            identifier: maskAuthIdentifier(token),
            messageMasked: maskAuthErrorMessage(e instanceof Error ? e.message : String(e)),
            error: e,
          });
          return token;
        }
      }

      const FIVE_MIN = 5 * 60 * 1000;
      try {
        if (!token.roleFetchedAt || Date.now() - (token.roleFetchedAt as number) > FIVE_MIN) {
          if (!token.sub) return token;
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            select: { role: true, sessionVersion: true },
          });
          if (!dbUser) return {};
          if (dbUser.sessionVersion === null || dbUser.sessionVersion === undefined) {
            authLogger.warn("sessionVersion DB null pasca-backfill — diperlakukan 0", {
              userId: token.sub,
            });
          }
          if (!isSessionVersionValid(token.sessionVersion, dbUser.sessionVersion)) return {};
          token.role = dbUser.role;
          token.sessionVersion = normalizeSessionVersion(dbUser.sessionVersion);
          token.roleFetchedAt = Date.now();
        }
        return token;
      } catch (e: unknown) {
        authLogger.error("[auth][error]", {
          code: "jwt_refresh_failed",
          identifier: maskAuthIdentifier(token),
          messageMasked: maskAuthErrorMessage(e instanceof Error ? e.message : String(e)),
          error: e,
        });
        return token;
      }
    },
    session({ session, token }) {
      return resolveSession({
        session: session as unknown as Parameters<
          typeof resolveSession
        >[0]["session"],
        token: token as unknown as Parameters<
          typeof resolveSession
        >[0]["token"],
      }) as unknown as typeof session;
    },
    async redirect({ url, baseUrl }) {
      try {
        if (url.startsWith("/")) return `${baseUrl}${url}`;
        if (new URL(url).origin === baseUrl) return url;
        return baseUrl;
      } catch (error) {
        authLogger.error("redirect callback gagal", {
          provider: "google",
          code: "google_callback_failed",
          error,
        });
        return baseUrl;
      }
    },
  },
  pages: authConfig.pages,
});
