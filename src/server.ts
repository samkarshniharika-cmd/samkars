import dotenv from 'dotenv';
dotenv.config({ path: ['.env.local', '.env'] });
import 'express-async-errors';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import argon2 from 'argon2';
import nodemailer from 'nodemailer';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from './db';
import { allowRoles, audit, csrfToken, hashToken, issueSession, requireAdmin, requireCsrf } from './security';

const app = express();
const authUrl = process.env.NEON_AUTH_BASE_URL;
const authOrigin = authUrl && new URL(authUrl).origin;
app.get('/account-config', (_, res) => {
  res.set('Cache-Control', 'no-store').json({ url: authUrl });
});
const port = Number(process.env.PORT || 3000);
const origin = process.env.APP_ORIGIN || `http://localhost:${port}`;
const modules = new Set(['homepage','navigation','contact-settings','footer','about','programs','corporate','coaches','coach-applications','gallery','blogs','clients','testimonials','faqs','privacy','terms','cookies','seo','social','theme','support-content']);
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' }, contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], scriptSrc: ["'self'"], connectSrc: ["'self'", ...(authOrigin ? [authOrigin] : [])], objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"] } } }));
app.use(cors({ origin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(express.static(path.resolve(process.cwd(), 'public'), { index: false, maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }));
app.use('/source-assets', express.static(path.resolve(process.cwd(), 'source-assets'), { maxAge: '1d' }));
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || 'uploads'), { maxAge: '1d', dotfiles: 'deny', index: false }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false });
const leadLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false });
const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });
const leadSchema = z.object({ kind: z.enum(['contact','consultation','corporate','coach','support']), name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(254), phone: z.string().trim().max(40).optional(), subject: z.string().trim().max(200).optional(), message: z.string().trim().min(5).max(5000) });
const itemSchema = z.object({ title: z.string().trim().min(1).max(200), slug: z.string().trim().max(220).nullable().optional(), data: z.record(z.string(), z.unknown()).default({}), published: z.boolean().default(false), sortOrder: z.number().int().min(-100000).max(100000).default(0) });
function legalPublishAllowed(module: string, item: z.infer<typeof itemSchema>, role?: string) {
  return !['privacy','terms','cookies'].includes(module) || !item.published || (role === 'SUPER_ADMIN' && item.data.ownerReviewed === true);
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/csrf', (req, res) => res.json({ token: csrfToken(req) }));
app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and password' });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !user.active || !(await argon2.verify(user.passwordHash, parsed.data.password))) return res.status(401).json({ error: 'Email or password is incorrect' });
  await issueSession({ id: user.id, email: user.email, name: user.name, role: user.role }, res);
  await prisma.auditLog.create({ data: { userId: user.id, action: 'LOGIN', entity: 'User', entityId: user.id, ip: req.ip } });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});
app.get('/api/auth/me', requireAdmin, (req, res) => res.json(req.admin));
const passwordLimiter = rateLimit({ windowMs: 900000, limit: 8 });
app.post('/api/auth/change-password', requireAdmin, requireCsrf, passwordLimiter, async (req, res) => {
  const parsed = z.object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z.string().min(14).max(200)
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Use 14 to 200 characters for the new password.' });
  const { currentPassword, newPassword } = parsed.data;
  const id = req.admin!.id;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user?.active || !(await argon2.verify(user.passwordHash, currentPassword))) {
    return res.status(403).json({ error: 'Current password is incorrect.' });
  }
  if (currentPassword === newPassword) return res.status(400).json({ error: 'Choose a different password.' });
  const passwordHash = await argon2.hash(newPassword);
  const changed = await prisma.$transaction(async tx => {
    const result = await tx.user.updateMany({
      where: { id, active: true, passwordHash: user.passwordHash },
      data: { passwordHash }
    });
    if (!result.count) return false;
    await tx.authSession.deleteMany({ where: { userId: id } });
    await tx.auditLog.create({ data: { userId: id, action: 'PASSWORD_CHANGED', entity: 'User', entityId: id, ip: req.ip } });
    return true;
  });
  if (!changed) return res.status(409).json({ error: 'Account changed. Sign in again.' });
  res.clearCookie(process.env.NODE_ENV === 'production' ? '__Host-samkarsh' : 'samkarsh_session', { path: '/' });
  res.sendStatus(204);
});
app.post('/api/auth/logout', requireAdmin, requireCsrf, async (req, res) => {
  const token = req.cookies?.[process.env.NODE_ENV === 'production' ? '__Host-samkarsh' : 'samkarsh_session'];
  if (typeof token === 'string') await prisma.authSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  res.clearCookie(process.env.NODE_ENV === 'production' ? '__Host-samkarsh' : 'samkarsh_session', { path: '/' }); res.status(204).end();
});

app.post('/api/leads', leadLimiter, async (req, res) => {
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check the submitted fields' });
  const data = parsed.data;
  const lead = await prisma.lead.create({ data: { ...data, email: data.email.toLowerCase() } });
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASSWORD && SMTP_FROM) {
    try {
      const transport = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT || 587), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASSWORD } });
      await transport.sendMail({ from: SMTP_FROM, to: 'samkarshho@gmail.com', subject: `New ${data.kind} enquiry`, text: `Name: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone || ''}\nSubject: ${data.subject || ''}\n\n${data.message}` });
    } catch (error) { console.error('Lead notification email failed', error); }
  }
  res.status(201).json({ id: lead.id, message: 'Enquiry received' });
});
app.get('/api/content/:module', async (req, res) => {
  if (!modules.has(req.params.module)) return res.status(404).json({ error: 'Unknown content module' });
  const rows = await prisma.contentEntry.findMany({ where: { module: req.params.module, published: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  res.json(rows);
});
app.get('/api/site-settings', async (_req, res) => {
  const entries = await prisma.siteSetting.findMany();
  res.json(Object.fromEntries(entries.map((entry) => [entry.key, entry.value])));
});

// The approved demo keeps its complete editable document in one JSON setting.
// Leads, sessions and activity remain separate private database records.
const defaultsPath = path.resolve(process.cwd(), 'prisma/default-site-content.json');
// Send invalidations only. The public endpoint supplies the sanitized content.
const visitors = new Set<express.Response>();
app.get('/api/site-events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no'
  });
  res.write('retry: 10000\n: connected\n\n');
  visitors.add(res);
  const heartbeat = setInterval(() => res.write(': online\n\n'), 25000);
  res.on('close', () => {
    clearInterval(heartbeat);
    visitors.delete(res);
  });
});
app.get('/api/site-state', async (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  const saved = await prisma.siteSetting.findUnique({ where: { key: 'approved-site-content' } });
  const value: any = saved?.value ?? JSON.parse(fs.readFileSync(defaultsPath, 'utf8'));
  res.json({ ...value, enquiries: [], applications: [], activity: [], visits: {} });
});
app.post('/api/page-view', leadLimiter, async (req, res) => {
  const route = z.string().regex(/^(home|about|programs|companies|coach|gallery|blogs|contact|privacy)$/).safeParse(req.body?.route);
  if (!route.success) return res.status(400).json({ error: 'Invalid page' });
  await prisma.pageView.create({ data: { route: route.data } });
  res.status(204).end();
});

app.use('/api/admin', requireAdmin, requireCsrf);
app.get('/api/admin/site-state', async (_req, res) => {
  const [saved, leads, activity, views] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: 'approved-site-content' } }),
    prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 1000 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { user: { select: { name: true } } } }),
    prisma.pageView.groupBy({ by: ['route'], _count: { _all: true } }),
  ]);
  const value: any = saved?.value ?? JSON.parse(fs.readFileSync(defaultsPath, 'utf8'));
  const convert = (l: any) => ({ id: l.id, name: l.name, email: l.email, phone: l.phone || '', message: l.message, subject: l.subject || '', audience: l.kind === 'corporate' ? 'Company' : l.kind, expertise: l.subject || '', created: l.createdAt, status: l.status === 'NEW' ? 'New' : l.status === 'IN_PROGRESS' ? 'In progress' : l.status === 'CONTACTED' ? 'Contacted' : l.status });
  res.json({ ...value, enquiries: leads.filter((l) => l.kind !== 'coach').map(convert), applications: leads.filter((l) => l.kind === 'coach').map(convert), activity: activity.map((a) => ({ msg: `${a.user?.name || 'Admin'}: ${a.action} ${a.entity}`, time: a.createdAt })), visits: Object.fromEntries(views.map((v) => [v.route, v._count._all])) });
});
app.put('/api/admin/site-state', allowRoles('SUPER_ADMIN','ADMIN','EDITOR'), async (req, res) => {
  const parsed = z.record(z.string(), z.unknown()).safeParse(req.body);
  if (!parsed.success || !parsed.data.brand || !parsed.data.pages || !Array.isArray(parsed.data.programs)) return res.status(400).json({ error: 'Invalid site content' });
  const { enquiries: _e, applications: _a, activity: _act, visits: _v, ...content } = parsed.data;
  const saved = await prisma.siteSetting.upsert({ where: { key: 'approved-site-content' }, create: { key: 'approved-site-content', value: content as any }, update: { value: content as any } });
  for (const visitor of visitors) visitor.write('data: updated\n\n');
  await audit(req, 'UPDATE', 'ApprovedSiteContent', saved.key);
  res.json({ saved: true, updatedAt: saved.updatedAt });
});
app.delete('/api/admin/leads/:id', allowRoles('SUPER_ADMIN','ADMIN'), async (req, res) => {
  await prisma.lead.delete({ where: { id: req.params.id } }).catch(() => null);
  await audit(req, 'DELETE', 'Lead', req.params.id); res.status(204).end();
});
app.get('/api/admin/overview', async (_req, res) => {
  const [total, fresh, byKind] = await Promise.all([prisma.lead.count(), prisma.lead.count({ where: { status: 'NEW' } }), prisma.lead.groupBy({ by: ['kind'], _count: { _all: true } })]);
  res.json({ total, fresh, byKind });
});
app.get('/api/admin/content/:module', async (req, res) => {
  if (!modules.has(req.params.module)) return res.status(404).json({ error: 'Unknown module' });
  const q = String(req.query.q || '').slice(0, 100); const published = req.query.published;
  const rows = await prisma.contentEntry.findMany({ where: { module: req.params.module, ...(published === 'true' ? { published: true } : published === 'false' ? { published: false } : {}), ...(q ? { title: { contains: q, mode: 'insensitive' } } : {}) }, orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }], take: 200 });
  res.json(rows);
});
app.post('/api/admin/content/:module', allowRoles('SUPER_ADMIN','ADMIN','EDITOR'), async (req, res) => {
  if (!modules.has(req.params.module)) return res.status(404).json({ error: 'Unknown module' });
  const parsed = itemSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Invalid content fields' });
  if (!legalPublishAllowed(req.params.module, parsed.data, req.admin?.role)) return res.status(403).json({ error: 'Policy publication requires Super Admin confirmation that owner review is complete.' });
  try { const item = await prisma.contentEntry.create({ data: { ...parsed.data, data: parsed.data.data as any, module: req.params.module } }); await audit(req, 'CREATE', req.params.module, item.id); res.status(201).json(item); } catch { res.status(409).json({ error: 'Could not create content. Check that the slug is unique.' }); }
});
app.put('/api/admin/content/:module/:id', allowRoles('SUPER_ADMIN','ADMIN','EDITOR'), async (req, res) => {
  if (!modules.has(req.params.module)) return res.status(404).json({ error: 'Unknown module' });
  const parsed = itemSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Invalid content fields' });
  if (!legalPublishAllowed(req.params.module, parsed.data, req.admin?.role)) return res.status(403).json({ error: 'Policy publication requires Super Admin confirmation that owner review is complete.' });
  const existing = await prisma.contentEntry.findFirst({ where: { id: req.params.id, module: req.params.module } }); if (!existing) return res.status(404).json({ error: 'Content not found' });
  try { const item = await prisma.contentEntry.update({ where: { id: existing.id }, data: { ...parsed.data, data: parsed.data.data as any } }); await audit(req, 'UPDATE', req.params.module, item.id); res.json(item); } catch { res.status(409).json({ error: 'Could not save content. Check that the slug is unique.' }); }
});
app.delete('/api/admin/content/:module/:id', allowRoles('SUPER_ADMIN','ADMIN'), async (req, res) => {
  if (!modules.has(req.params.module)) return res.status(404).json({ error: 'Unknown module' });
  const existing = await prisma.contentEntry.findFirst({ where: { id: req.params.id, module: req.params.module } }); if (!existing) return res.status(404).json({ error: 'Content not found' });
  await prisma.contentEntry.delete({ where: { id: existing.id } }); await audit(req, 'DELETE', req.params.module, existing.id); res.status(204).end();
});
app.get('/api/admin/leads', allowRoles('SUPER_ADMIN','ADMIN'), async (req, res) => {
  const q = String(req.query.q || '').slice(0, 100); const kind = String(req.query.kind || ''); const status = String(req.query.status || '');
  const leads = await prisma.lead.findMany({ where: { ...(kind ? { kind } : {}), ...(status ? { status: status as any } : {}), ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }, { message: { contains: q, mode: 'insensitive' } }] } : {}) }, orderBy: { createdAt: 'desc' }, take: 500 });
  res.json(leads);
});
app.patch('/api/admin/leads/:id', allowRoles('SUPER_ADMIN','ADMIN'), async (req, res) => {
  const parsed = z.object({ status: z.enum(['NEW','IN_PROGRESS','CONTACTED','RESOLVED','CLOSED']).optional(), notes: z.string().max(5000).optional() }).safeParse(req.body);
  if (!parsed.success || !Object.keys(parsed.data || {}).length) return res.status(400).json({ error: 'Invalid update' });
  const lead = await prisma.lead.update({ where: { id: req.params.id }, data: parsed.data }).catch(() => null);
  if (!lead) return res.status(404).json({ error: 'Lead not found' }); await audit(req, 'UPDATE', 'Lead', lead.id); res.json(lead);
});
app.get('/api/admin/leads.csv', allowRoles('SUPER_ADMIN','ADMIN'), async (_req, res) => {
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 10000 });
  const cell = (value: unknown) => `"${String(value ?? '').replaceAll('"','""').replace(/[\r\n]+/g, ' ')}"`;
  res.type('text/csv').attachment('samkarsh-leads.csv').send(['id,kind,name,email,phone,subject,message,status,createdAt', ...leads.map((l) => [l.id,l.kind,l.name,l.email,l.phone,l.subject,l.message,l.status,l.createdAt.toISOString()].map(cell).join(','))].join('\r\n'));
});
app.get('/api/admin/audit', allowRoles('SUPER_ADMIN','ADMIN'), async (_req, res) => res.json(await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 300, include: { user: { select: { name: true, email: true } } } })));
app.get('/api/admin/users', allowRoles('SUPER_ADMIN'), async (_req, res) => res.json(await prisma.user.findMany({ select: { id:true,email:true,name:true,role:true,active:true,createdAt:true }, orderBy: { createdAt: 'desc' } })));
app.post('/api/admin/users', allowRoles('SUPER_ADMIN'), async (req, res) => {
  const parsed = z.object({ name:z.string().trim().min(2).max(100),email:z.string().email().max(254),password:z.string().min(12).max(200),role:z.enum(['ADMIN','EDITOR']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Use a valid name, email, role and password (at least 12 characters)' });
  try { const user = await prisma.user.create({ data: { ...parsed.data, email: parsed.data.email.toLowerCase(), passwordHash: await argon2.hash(parsed.data.password) }, select: { id:true,name:true,email:true,role:true,active:true } }); await audit(req, 'CREATE', 'User', user.id); res.status(201).json(user); } catch { res.status(409).json({ error: 'That email is already in use' }); }
});
app.patch('/api/admin/settings/:key', allowRoles('SUPER_ADMIN','ADMIN'), async (req, res) => {
  const key = z.string().regex(/^[a-z0-9-]{2,80}$/).safeParse(req.params.key); if (!key.success) return res.status(400).json({ error: 'Invalid setting key' });
  const parsed = z.unknown().safeParse(req.body?.value); if (!parsed.success) return res.status(400).json({ error: 'Invalid setting value' });
  const setting = await prisma.siteSetting.upsert({ where: { key: key.data }, create: { key: key.data, value: parsed.data as any }, update: { value: parsed.data as any } }); await audit(req, 'UPDATE', 'SiteSetting', setting.key); res.json(setting);
});

const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads'); fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.diskStorage({ destination: uploadDir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`) }), limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 12) * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => cb(null, ['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'].includes(file.mimetype)) });
app.post('/api/admin/media', allowRoles('SUPER_ADMIN','ADMIN','EDITOR'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a supported image or video' });
  const head = fs.readFileSync(req.file.path).subarray(0, 16);
  const valid = req.file.mimetype === 'image/jpeg' ? head[0]===0xff&&head[1]===0xd8&&head[2]===0xff
    : req.file.mimetype === 'image/png' ? head.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : req.file.mimetype === 'image/gif' ? ['GIF87a','GIF89a'].includes(head.subarray(0,6).toString())
    : req.file.mimetype === 'image/webp' ? head.subarray(0,4).toString()==='RIFF'&&head.subarray(8,12).toString()==='WEBP'
    : req.file.mimetype === 'video/mp4' ? head.subarray(4,8).toString()==='ftyp'
    : req.file.mimetype === 'video/webm' ? head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])) : false;
  if (!valid) { fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'File content does not match an allowed image or video format' }); }
  const extension: Record<string,string> = { 'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif','video/mp4':'.mp4','video/webm':'.webm' };
  const safeName = `${Date.now()}-${randomUUID()}${extension[req.file.mimetype]}`;
  fs.renameSync(req.file.path, path.join(uploadDir, safeName));
  req.file.filename = safeName;
  await audit(req, 'UPLOAD', 'Media', undefined, { filename: req.file.filename, mimetype: req.file.mimetype }); res.status(201).json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size, type: req.file.mimetype });
});

app.get('/admin', (_req, res) => res.redirect(302, '/#admin/overview'));
app.get('/404', (_req, res) => res.status(404).sendFile(path.resolve(process.cwd(), 'public/404.html')));
app.get('/privacy', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/terms', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/cookies', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/security', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/help', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/faq', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/consultation', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/join-as-coach', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/programs/:slug', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/blogs/:slug', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/info.html')));
app.get('/sitemap.xml', (_req, res) => { const base = origin.replace(/\/$/, ''); res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/','/privacy','/terms','/cookies','/security','/help','/faq','/consultation'].map((route)=>`<url><loc>${base}${route}</loc></url>`).join('')}</urlset>`); });
app.get('/robots.txt', (_req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${origin.replace(/\/$/, '')}/sitemap.xml\n`));
app.get('/', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/index.html')));
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => { console.error(error); if (error instanceof multer.MulterError) return res.status(400).json({ error: 'Upload is too large or invalid' }); res.status(500).json({ error: 'Server error' }); });
app.use((req, res) => req.path.startsWith('/api/') ? res.status(404).json({ error: 'Not found' }) : res.status(404).sendFile(path.resolve(process.cwd(), 'public/404.html')));

app.listen(port, () => console.log(`SAMKARSH running at ${origin}`));
