// Reference divisional charts from XALEN Ephemeris (Apache-2.0), for test/vedic_check.js. Used as a black-box
// oracle: its output only, none of its code. Fetch the pinned package first:
//   npm pack @xalen/wasm@0.7.0 && tar xzf xalen-wasm-0.7.0.tgz      (gives package/)
//   cp package/xalen_wasm.js package/xalen_wasm.mjs                  (the package is ESM; .mjs keeps Node happy)
// Run: node reference/xalen_refs.mjs <package dir> > test/ref_vargas.json
import fs from 'node:fs';
const [pkg] = process.argv.slice(2);
const { default: init, XalenWasm } = await import(`${pkg}/xalen_wasm.mjs`);
await init({ module_or_path: fs.readFileSync(`${pkg}/xalen_wasm_bg.wasm`) });
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const VARGAS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
let seed = 11;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const lons = Array.from({ length: 2000 }, () => rnd() * 360);
for (const n of VARGAS) for (let k = 1; k < 12 * n; k++) { const b = (k * 30) / n; lons.push(b - 1e-7, b + 1e-7); } // every part boundary, both sides
for (const b of [5, 10, 12, 18, 20, 25]) for (let s = 0; s < 12; s++) lons.push(30 * s + b - 1e-7, 30 * s + b + 1e-7); // Trimsamsa boundaries
const rows = lons.map(lon => [Number(lon.toFixed(9)), ...VARGAS.map(n => SIGNS.indexOf(XalenWasm.divisionalChart(lon, n).match(/\((\w+)\)/)[1]))]);
process.stdout.write(JSON.stringify({ source: '@xalen/wasm 0.7.0 divisionalChart', vargas: VARGAS, rows }));
