// node scripts/hashCitizens.js citizen.raw.json citizen.json
// raw: [{ "cnic": "12345-1234567-1", "name": "...", "phone": "..." }]
const fs = require('fs'); const crypto = require('crypto');
const [inp = 'citizen.raw.json', out = 'citizen.json'] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(inp, 'utf8')).map((r) => ({
  cnic_hash: crypto.createHash('sha256').update(String(r.cnic).replace(/\D/g, '')).digest('hex'),
  name: r.name, phone: r.phone }));
fs.writeFileSync(out, JSON.stringify(rows)); console.log(`Hashed ${rows.length} citizens -> ${out}`);
