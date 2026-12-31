const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('reference-pack/approved-demo/app.js','utf8');
const data = source.slice(source.indexOf('const D={'), source.indexOf("const KEY='samkarsh-preview-v3';"));
const context = {};
vm.runInNewContext(`${data}\nglobalThis.approvedDefaults = D;`, context);
fs.writeFileSync('prisma/default-site-content.json', JSON.stringify(context.approvedDefaults, null, 2) + '\n');
