import 'dotenv/config';
import fs from 'node:fs';
import { prisma } from '../src/db';

async function main() {
  const defaults = JSON.parse(fs.readFileSync('prisma/default-site-content.json','utf8'));
  delete defaults.enquiries; delete defaults.applications; delete defaults.activity; delete defaults.visits;
  await prisma.siteSetting.upsert({
    where: { key: 'approved-site-content' },
    create: { key: 'approved-site-content', value: defaults },
    update: { value: defaults },
  });
}

main().finally(() => prisma.$disconnect());
