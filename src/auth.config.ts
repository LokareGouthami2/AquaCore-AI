import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client"; // type-only — erased at compile time, safe for the edge/proxy bundle

/**
 * Edge-safe piece of the NextAuth config (used by middleware). Keep this
 * free of anything that touches Prisma/bcrypt — those only run in the
 * Node runtime, in auth.ts.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;

      const isPublic =
        pathname === "/login" ||
        pathname.startsWith("/api/auth") ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/uploads");

      if (isPublic) return true;
      return isLoggedIn;
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.studentId = user.studentId ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as Role;
        session.user.studentId = (token.studentId as string | null) ?? null;
      }
      return session;
    },
  },
  providers: [], // populated in auth.ts (Node runtime) with the Credentials provider
} satisfies NextAuthConfig;
