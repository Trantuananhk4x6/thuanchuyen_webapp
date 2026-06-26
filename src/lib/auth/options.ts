import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import { createHash } from "crypto";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/db/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as never,
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },

  providers: [
    // ── Google OAuth (chỉ kích hoạt khi có credentials) ─────────────────────
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        })]
      : []),

    // ── Email OTP (6 chữ số, gửi qua Resend) ────────────────────────────────
    CredentialsProvider({
      id: "email-otp",
      name: "Email OTP",
      credentials: {
        email: { label: "Email", type: "email" },
        otp:   { label: "Mã OTP", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.otp) return null;

        const codeHash = createHash("sha256")
          .update(credentials.otp.trim())
          .digest("hex");

        const record = await prisma.emailOtp.findFirst({
          where: {
            email: credentials.email,
            used: false,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: "desc" },
        });

        if (!record) throw new Error("Mã OTP không hợp lệ hoặc đã hết hạn");
        if (record.attempts >= 5) throw new Error("Đã nhập sai quá 5 lần");

        if (record.codeHash !== codeHash) {
          await prisma.emailOtp.update({
            where: { id: record.id },
            data: { attempts: { increment: 1 } },
          });
          throw new Error("Mã OTP không chính xác");
        }

        await prisma.emailOtp.update({
          where: { id: record.id },
          data: { used: true },
        });

        // Tạo user nếu chưa có
        let user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });
        if (!user) {
          user = await prisma.user.create({
            data: { email: credentials.email, role: "CUSTOMER" },
          });
        }
        if (user.isBlocked) throw new Error("Tài khoản đã bị khóa");

        return {
          id: user.id,
          email: user.email ?? "",
          name: user.fullName,
          image: user.avatarUrl,
        };
      },
    }),

    // ── Email + Mật khẩu ────────────────────────────────────────────────────
    CredentialsProvider({
      id: "credentials",
      name: "Email & Mật khẩu",
      credentials: {
        email:    { label: "Email", type: "email" },
        password: { label: "Mật khẩu", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });
        if (!user?.passwordHash) throw new Error("Email chưa đăng ký mật khẩu");
        if (user.isBlocked) throw new Error("Tài khoản đã bị khóa");

        const valid = await compare(credentials.password, user.passwordHash);
        if (!valid) throw new Error("Mật khẩu không đúng");

        return {
          id: user.id,
          email: user.email ?? "",
          name: user.fullName,
          image: user.avatarUrl,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        token.userId = user.id;
        token.role = dbUser?.role ?? "CUSTOMER";
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.userId as string;
      session.user.role = token.role as string;
      return session;
    },
  },
};
