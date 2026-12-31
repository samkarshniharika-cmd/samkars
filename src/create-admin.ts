import 'dotenv/config';
import argon2 from 'argon2';
import { z } from 'zod';
import { prisma } from './db';

async function main() {
  const parsed = z.object({ email: z.string().email(), name: z.string().min(2), password: z.string().min(14) }).safeParse({ email: process.env.ADMIN_EMAIL, name: process.env.ADMIN_NAME, password: process.env.ADMIN_PASSWORD });
  if (!parsed.success) throw new Error('Set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD (at least 14 characters) before running this command.');
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error('An account for ADMIN_EMAIL already exists; no changes made.');
  await prisma.user.create({ data: { email, name: parsed.data.name, passwordHash: await argon2.hash(parsed.data.password), role: 'SUPER_ADMIN' } });
  console.log('Super Admin created. Remove ADMIN_PASSWORD from your shell environment now.');
}
main().finally(() => prisma.$disconnect());
