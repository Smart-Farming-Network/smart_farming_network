import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/libs/prisma";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase().trim() },
        include: { profile: true },
        });

        if (!user) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.profile ? `${user.profile.firstName ?? ""} ${user.profile.lastName ?? ""}`.trim() : user.email,
          role: user.role,
        };
      },
    }),
  ],

  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET,

  callbacks: {
    async jwt({ token, user }) {
      const id = user?.id ?? token.id;
      if (!id) return null;

      const account = await prisma.user.findUnique({
        where: { id },
        select: {
          role: true,
          permissions: { select: { permission: { select: { key: true } } } },
        },
      });
      if (!account) return null;

      token.id = id;
      token.role = account.role;
      token.permissions = account.permissions.map(({ permission }) => permission.key);

      return token;
    },

    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.permissions = token.permissions || [];
      return session;
    },
  },
};
