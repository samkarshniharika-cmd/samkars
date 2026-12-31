const fs = require('node:fs');
const zlib = require('node:zlib');
const bytes = fs.readFileSync('source-assets/Samkarsh Website Content (1).pdf');
let position = 0;
let found = 0;
while ((position = bytes.indexOf(Buffer.from('stream'), position)) >= 0) {
  let start = position + 6;
  if (bytes[start] === 13 && bytes[start + 1] === 10) start += 2;
  else if (bytes[start] === 10) start += 1;
  const end = bytes.indexOf(Buffer.from('endstream'), start);
  if (end < 0) break;
  try {
    const decoded = zlib.inflateSync(bytes.subarray(start, end)).toString('latin1');
    if (decoded.includes('BT') && (decoded.includes('Tj') || decoded.includes('TJ'))) {
      found++;
      console.log(`--- PAGE ${found} ---`);
      const arrays = /\[([^\]]*)\]\s*TJ/g;
      for (const match of decoded.matchAll(arrays)) {
        const pieces = [...match[1].matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((part) => part[1].replace(/\\([()\\])/g, '$1').replace(/\\n/g,' ').replace(/\\r/g,' '));
        const line = pieces.join('').trim();
        if (line) console.log(line);
      }
    }
  } catch {}
  position = end + 9;
}
console.log(`Content streams: ${found}`);
