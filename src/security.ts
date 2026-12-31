import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { prisma } from './db';

const secretValue = process.env.AUTH_SECRET;
if (!secretValue || secretValue.length < 32) throw new Error('AUTH_SECRET must contain at least 32 characters');
const secret = new TextEncoder().encode(secretValue);
const cookieName = process.env.NODE_ENV === 'production' ? '__Host-samkarsh' : 'samkarsh_session';
export type AdminUser = { id: string; email: string; name: string; role: string };
declare global { namespace Express { interface Request { admin?: AdminUser } } }

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export async function issueSession(user: AdminUser, res: Response) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await prisma.authSession.create({ data: { tokenHash: hashToken(token), userId: user.id, expiresAt } });
  res.cookie(cookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 60 * 60 * 1000 });
  return token;
}
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[cookieName];
    if (!token || typeof token !== 'string') return res.status(401).json({ error: 'Authentication required' });
    const session = await prisma.authSession.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!session || session.expiresAt < new Date() || !session.user.active) return res.status(401).json({ error: 'Session expired' });
    req.admin = { id: session.user.id, email: session.user.email, name: session.user.name, role: session.user.role };
    next();
  } catch { res.status(401).json({ error: 'Authentication required' }); }
}
export function allowRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => req.admin && roles.includes(req.admin.role) ? next() : res.status(403).json({ error: 'Insufficient permissions' });
}
export const csrfToken = (req: Request) => createHmac('sha256', secret).update(String(req.cookies?.[cookieName] || '')).digest('hex');
export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin && origin !== process.env.APP_ORIGIN) return res.status(403).json({ error: 'Origin rejected' });
  if (!req.get('x-csrf-token') || req.get('x-csrf-token') !== csrfToken(req)) return res.status(403).json({ error: 'CSRF validation failed' });
  next();
}
export async function audit(req: Request, action: string, entity: string, entityId?: string, metadata: object = {}) {
  await prisma.auditLog.create({ data: { userId: req.admin?.id, action, entity, entityId, metadata: metadata as any, ip: req.ip } });
}
