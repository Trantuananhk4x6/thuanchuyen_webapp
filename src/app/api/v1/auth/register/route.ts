import { NextRequest } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { ok, Errors } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";

const RegisterSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự"),
  fullName: z.string().min(2).max(100).optional(),
  role: z.enum(["CUSTOMER", "DRIVER"]).default("CUSTOMER"),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) return Errors.validation(parsed.error.errors[0].message);

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return Errors.conflict("Email đã được sử dụng");

  const passwordHash = await hash(parsed.data.password, 12);

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      passwordHash,
      fullName: parsed.data.fullName,
      role: parsed.data.role,
    },
    select: { id: true, email: true, fullName: true, role: true },
  });

  return ok({ user }, 201);
}
