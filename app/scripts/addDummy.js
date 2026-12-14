// node scripts/addDummy.js  -> writes citizen.raw.json (2 real samples + Dummy 1..15), plain CNICs
const fs = require('fs');
const rows = [
  { cnic: '25703-1419610-5', name: 'Ayesha Bibi', phone: '0311-2458591' },
  { cnic: '35202-1234567-8', name: 'Fatima Noor', phone: '0300-1234567' },
];
for (let i = 1; i <= 15; i++) {
  const n = String(i).padStart(2, '0');
  rows.push({ cnic: `99900-00000${n}-${i % 10}`, name: `Dummy ${i}`, phone: `0300-00000${n}` });
}
fs.writeFileSync('citizen.raw.json', JSON.stringify(rows, null, 1));
console.log('Test CNICs:'); rows.forEach((r) => console.log(' ', r.cnic, r.name));
