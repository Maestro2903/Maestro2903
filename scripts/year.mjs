// Draws the last year of contributions as a city block at night, seen from its corner: a building is a day, and the
// taller it is the more there was. The view is the one Jason Long's Isometric Contributions made famous.
// Runs every night in .github/workflows/year.yml. No packages: only Node and GitHub's own API.
import { readFileSync, writeFileSync } from "node:fs";
import { TONES, voxels } from "./voxels.mjs";

const login = process.env.LOGIN ?? "Maestro2903", here = (p) => new URL(p, import.meta.url), json = (p) => JSON.parse(readFileSync(here(p)));
const r = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ query: "query($login:String!){user(login:$login){contributionsCollection{restrictedContributionsCount contributionCalendar{weeks{contributionDays{contributionCount date}}}}}}", variables: { login } }),
});
const got = (await r.json()).data?.user?.contributionsCollection;
if (!got) throw new Error(`GitHub gave no calendar (${r.status})`); // the last picture stays

// Private work, as a number for each day and nothing else. Once GitHub counts it by itself (Contribution settings,
// Private contributions), its own numbers are used and this file is not.
const mine = got.restrictedContributionsCount ? {} : json("./private.json");
const weeks = got.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, n: d.contributionCount + (mine[d.date] ?? 0) })));
const days = weeks.flat(), total = days.reduce((a, d) => a + d.n, 0), busiest = Math.max(...days.map((d) => d.n)), active = days.filter((d) => d.n).length;
let streak = 0, run = 0;
for (const d of days) streak = Math.max(streak, (run = d.n ? run + 1 : 0));

let seed = 7; // the same city every night, apart from what changed
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, f1 = (n) => +n.toFixed(1);
const words = json("./words.json"), W = 1200, H = 760, A = 18, Bv = 9, X0 = 170, Y0 = 138, TALL = 205;
const text = (key, x, y, size, fill, right = false) => { const o = words[key], k = size / 100; return `<path transform="translate(${f1(right ? x - o.w * k : x)} ${y}) scale(${k})" fill="${fill}" d="${o.d}"/>`; };
const wide = (n, size) => [...String(n)].reduce((a, c) => a + words["n" + c].w * size * 0.009, 0);
const number = (n, x, y, size, fill) => { let at = x; return [...String(n)].map((c) => { const o = words["n" + c], p = `<path transform="translate(${f1(at)} ${y}) scale(${(size * 0.009).toFixed(3)} ${size / 100})" fill="${fill}" d="${o.d}"/>`; at += o.w * size * 0.009; return p; }).join(""); };

// a place on the ground (w weeks along, d days across, z up) to a place in the picture
const at = (w, d, z = 0) => `${f1(X0 + (w - d) * A)} ${f1(Y0 + (w + d) * Bv - z)}`;
const floor = (w, d, lw, ld) => `M${at(w, d)}L${at(w + lw, d)}L${at(w + lw, d + ld)}L${at(w, d + ld)}z`;
const box = (w, d, z, lw, ld, h, [front, top, side]) => `<path fill="${front}" d="M${at(w, d + ld, z)}L${at(w + lw, d + ld, z)}L${at(w + lw, d + ld, z + h)}L${at(w, d + ld, z + h)}z"/><path fill="${side}" d="M${at(w + lw, d + ld, z)}L${at(w + lw, d, z)}L${at(w + lw, d, z + h)}L${at(w + lw, d + ld, z + h)}z"/><path fill="${top}" d="M${at(w, d, z + h)}L${at(w + lw, d, z + h)}L${at(w + lw, d + ld, z + h)}L${at(w, d + ld, z + h)}z"/>`;

const LEVELS = [["blue", 0], ["purple", 3], ["pink", 7], ["orange", 14], ["yellow", 25]], level = (n) => LEVELS.findLast(([, from]) => n >= from)[0];
let sky = "", empty = "", city = "", months = "", flag = "", first = true;
for (let i = 0; i < 80; i++) { const x = rnd() * W, y = rnd() * 420; if (y > 90 + x * 0.36 || (x > 640 && y < 250)) continue; sky += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.8 + rnd() * 1.2)}" fill="#fff" opacity="${f1(0.25 + rnd() * 0.5)}"${i % 4 ? "" : ` class="tw" style="animation-delay:${f1(-rnd() * 5)}s"`}/>`; }

const lots = [];
weeks.forEach((week, w) => week.forEach((day) => lots.push({ w, d: new Date(`${day.date}T00:00:00Z`).getUTCDay(), ...day })));
lots.sort((a, b) => a.w + a.d - b.w - b.d || a.w - b.w); // the far ones first
for (const { w, d, n } of lots) {
  if (!n) { empty += floor(w + 0.08, d + 0.08, 0.84, 0.84); continue; }
  const h = 9 + (n / busiest) ** 0.62 * TALL, tone = level(n), inset = 0.09, size = 1 - inset * 2, w0 = w + inset, d0 = d + inset, lit = tone === "yellow" ? "#fff" : "#ffe27f";
  // windows: dashed lines down the two walls we see
  let rows = "";
  if (h > 20) for (const k of [0.3, 0.7]) for (const wall of [at(w0 + size * k, d0 + size, h - 5), at(w0 + size, d0 + size * k, h - 5)]) rows += `M${wall}v${f1(-(5 - h) - 4)}`;
  city += `<g class="up" style="animation-delay:${(w * 0.02).toFixed(2)}s">${box(w0, d0, 0, size, size, h, TONES[tone])}${rows ? `<path d="${rows}" stroke="${lit}" stroke-width="2.6" stroke-dasharray="${rnd() < 0.5 ? "3.4 4" : "3.4 4 3.4 11.4"}" opacity=".9"${rnd() < 0.2 ? ` class="bl" style="animation-delay:${f1(-rnd() * 7)}s"` : ""}/>` : ""}</g>`;
  if (n === busiest && first) { first = false; const [x, y] = at(w + 0.5, d + 0.5, h).split(" ").map(Number), wd = wide(n, 26) + 20; flag = `<path stroke="#f4f4f4" stroke-width="2.500" d="M${x} ${y}v-44"/><rect x="${x}" y="${y - 46}" width="${f1(wd)}" height="32" fill="#f4f4f4"/>${number(n, x + 10, y - 20.500, 26, "#101010")}`; }
}

// the street in front, with the months painted beside it
const NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
weeks.forEach((week, w) => { const one = week.find((d) => d.date.endsWith("-01")); if (!one || w > weeks.length - 3) return; const o = words[NAMES[+one.date.slice(5, 7) - 1]], [x, y] = at(w + 1.900, 10.900).split(" "); months += `<path transform="matrix(.215 .1075 -.16 .08 ${x} ${y})" fill="#aab0bb" d="${o.d}"/>`; });
const dark = ["#17181c", "#2b2d33", "#0c0d10"], red = TONES.red, white = ["#e4e4e4", "#ffffff", "#bdbdbd"];
const car = box(0.2, 0.1, 0, 0.5, 0.3, 7, dark) + box(2.300, 0.1, 0, 0.45, 0.3, 6, dark) + box(0, 0.35, 3, 3, 0.55, 5, red) + box(0.7, 0.2, 3, 1.100, 0.85, 6, red) + box(1.100, 0.45, 9, 0.5, 0.35, 4, white) + box(0.2, 0.95, 0, 0.5, 0.3, 7, dark) + box(2.300, 0.95, 0, 0.45, 0.3, 6, dark) + box(-0.1, 0.1, 9, 0.35, 1.100, 5, red) + box(2.900, 0.1, 2, 0.3, 1.100, 3, white);

// wider numbers than the voxel letters have, so an 8 reads as an 8
const DIGITS = [".##.#..##..##..#.##.", ".#..##...#...#..###.", "###....#.##.#...####", "###....#.##....####.", "#..##..#####...#...#", "#####...###....####.", ".####...###.#..#.##.", "####...#..#..#...#..", ".##.#..#.##.#..#.##.", ".##.#..#.###...####."].map((d) => d.match(/.{4}/g));
const big = voxels([0, 1, 2, 3, 4].map((y) => [...String(total)].map((c) => DIGITS[c][y]).join(".")), "pink", { size: 21 });
const moon = voxels(["...####..", ".####....", ".###.....", "###......", "###......", "###......", ".###....#", ".#######.", "...####.."], "yellow", { size: 7 });
const stat = (n, label, y) => number(n, 46, y, 58, "#f4f4f4") + text(label, 46 + Math.max(wide(n, 58) + 16, 0), y, 34, "#b4b4b4");
const legend = `<g transform="translate(${W - 46 - 256} 252)">${text("quiet", 0, 20, 27, "#a8a8a8")}${LEVELS.map(([t], i) => `<rect x="${68 + i * 27}" y="2" width="21" height="21" fill="${TONES[t][0]}"/>`).join("")}${text("loud", 256, 20, 27, "#a8a8a8", true)}</g>`;
const css = `@keyframes up{from{transform:translateY(26px)}}.up{animation:up .7s cubic-bezier(.2,.9,.3,1) both}@keyframes tw{50%{opacity:.1}}.tw{animation:tw 4s ease-in-out infinite}@keyframes bl{0%,60%{opacity:.9}65%,92%{opacity:.2}97%{opacity:.9}}.bl{animation:bl 7s linear infinite}@keyframes go{from{transform:translate(${-6 * A}px,${-6 * Bv}px)}to{transform:translate(${72 * A}px,${72 * Bv}px)}}.go{animation:go 10s linear infinite}@keyframes fl{50%{transform:translateY(-6px)}}.fl{animation:fl 6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
const line = (d) => `M${at(-14, d)}L${at(74, d)}`;
writeFileSync(here("../art/year.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${total} contributions in the last year, private work included. ${busiest} on the busiest day, ${active} days at it, ${streak} days in a row."><style>${css}</style><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0b0d14"/><stop offset="1" stop-color="#1d1f45"/></linearGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="26"/></clipPath></defs><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#s)"/>${sky}<g transform="translate(52 40) rotate(-14)"><g class="fl">${moon.svg}</g></g>
${box(-0.4, -0.4, -12, weeks.length + 0.8, 7.800, 12, ["#262a3a", "#171a26", "#1c1f2c"])}<path fill="#2a2f42" d="${empty}"/>${city}${flag}
<path fill="#0f1015" d="${floor(-14, 8.300, 88, 1.900)}"/><path stroke="#4a4f5e" stroke-width="3" d="${line(8.300)}${line(10.200)}"/><path stroke="#f4f4f4" stroke-width="3" stroke-dasharray="22 20" opacity=".55" d="${line(9.250)}"/>${months}<g transform="translate(${-8.600 * A} ${8.600 * Bv})"><g class="go">${car}</g></g>
<g transform="translate(${W - 46 - big.w} 44)">${big.svg}</g>${text("contributions in the last year", W - 46, 204, 40, "#f4f4f4", true)}${Object.keys(mine).length || got.restrictedContributionsCount ? text("private work included", W - 46, 238, 29, "#a8a8a8", true) : ""}${legend}
${stat(busiest, "on the busiest day", 578)}${stat(active, "days at it", 644)}${stat(streak, "days in a row, once", 710)}<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="25" fill="none" stroke="#fff" opacity=".14" stroke-width="2"/></g></svg>\n`);
console.log({ total, busiest, active, streak });
