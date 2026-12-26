// Draws the last year of contributions as a city at night: a building is a week, and the taller it is the more there was.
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
const words = json("./words.json"), W = 1200, H = 600, GROUND = 478, LEFT = 46, STEP = 20.7, B = 15, DX = 5;
const text = (key, x, y, size, fill, right = false) => { const o = words[key], k = size / 100; return `<path transform="translate(${f1(right ? x - o.w * k : x)} ${y}) scale(${k})" fill="${fill}" d="${o.d}"/>`; };
const number = (n, x, y, size, fill, right = false) => { const g = [...String(n)].map((c) => words["n" + c]), k = size / 100, w = g.reduce((a, o) => a + o.w * k * 0.9, 0); let at = right ? x - w : x; return g.map((o) => { const p = `<path transform="translate(${f1(at)} ${y}) scale(${f1(k * 0.9 * 100) / 100} ${k})" fill="${fill}" d="${o.d}"/>`; at += o.w * k * 0.9; return p; }).join(""); };

let sky = "", far = "", city = "", months = "";
for (let i = 0; i < 90; i++) {
  const x = f1(rnd() * W), y = f1(20 + rnd() * 330);
  if ((x < 420 && y < 205) || (x > 540 && y < 140)) continue; // not behind the words
  sky += `<circle cx="${x}" cy="${y}" r="${f1(0.8 + rnd() * 1.3)}" fill="#fff" opacity="${f1(0.25 + rnd() * 0.5)}"${i % 4 ? "" : ` class="tw" style="animation-delay:${f1(-rnd() * 5)}s"`}/>`;
}
for (let x = 0; x < W; ) { const w = 26 + rnd() * 44, h = 40 + rnd() * 92; far += `M${f1(x)} ${GROUND}v${f1(-h)}h${f1(w)}V${GROUND}z`; x += w - 1; }

const top = Math.max(...weeks.map((w) => w.reduce((a, d) => a + d.n, 0)));
weeks.forEach((week, i) => {
  const n = week.reduce((a, d) => a + d.n, 0), x = f1(LEFT + i * STEP), first = week.find((d) => d.date.endsWith("-01") || +d.date.slice(8) <= 7);
  if (first && week.some((d) => d.date.endsWith("-01")) && i > 0 && i < weeks.length - 1) months += text(["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][+week.find((d) => d.date.endsWith("-01")).date.slice(5, 7) - 1], x, 572, 15, "#8b9099");
  if (!n) return void (city += `<path fill="#23262e" d="M${x} ${GROUND}v-5h${B}v5z"/>`);
  const floors = Math.max(1, Math.round((n / top) ** 0.55 * 25)), h = floors * 11 + 6, y = GROUND - h, tone = n >= top * 0.55 ? "yellow" : n >= top * 0.3 ? "orange" : n >= top * 0.15 ? "pink" : n >= top * 0.06 ? "purple" : "blue", [front, edge, side] = TONES[tone];
  const share = week.filter((d) => d.n).length / 7, lit = tone === "yellow" || tone === "orange" ? "#fff" : "#ffe27f", dark = side;
  let windows = "";
  for (let f = 0; f < floors; f++) for (const c of [2.6, 8.8]) { const on = rnd() < 0.25 + share * 0.7; windows += `<rect x="${f1(x + c)}" y="${f1(y + 6 + f * 11)}" width="3.8" height="5.6" fill="${on ? lit : dark}"${on && rnd() < 0.09 ? ` class="bl" style="animation-delay:${f1(-rnd() * 7)}s"` : ""}/>`; }
  city += `<g class="up" style="animation-delay:${f1(i * 0.03 * 10) / 10}s"><path fill="${side}" d="M${x + B} ${GROUND}v${-h}l${DX} ${-DX}v${h + DX}z"/><path fill="${edge}" d="M${x} ${y}l${DX} ${-DX}h${B}l${-DX} ${DX}z"/><path fill="${front}" d="M${x} ${GROUND}v${-h}h${B}v${h}z"/>${windows}${n === top ? `<path stroke="#c9ccd1" stroke-width="2" d="M${x + 9} ${y - 3}v-24"/><circle class="bl" cx="${x + 9}" cy="${y - 29}" r="3.4" fill="#ff2a1f"/>` : ""}</g>`;
});

// wider numbers than the voxel letters have, so an 8 reads as an 8
const DIGITS = [".##.#..##..##..#.##.", ".#..##...#...#..###.", "###....#.##.#...####", "###....#.##....####.", "#..##..#####...#...#", "#####...###....####.", ".####...###.#..#.##.", "####...#..#..#...#..", ".##.#..#.##.#..#.##.", ".##.#..#.###...####."].map((d) => d.match(/.{4}/g));
const big = voxels([0, 1, 2, 3, 4].map((y) => [...String(total)].map((c) => DIGITS[c][y]).join(".")), "pink", { size: 15 }), moon = voxels(["...####..", ".####....", ".###.....", "###......", "###......", "###......", ".###....#", ".#######.", "...####.."], "yellow", { size: 8 });
const car = voxels(["#.......##........", "#.....#####.......", "##################", "..xxx........xxx..", "..xxx........xxx.."], "red", { size: 5, deep: 0.4, tone2: "dark" });
const stat = (n, label, x) => number(n, x, 92, 50, "#f4f4f4", true) + text(label, x, 122, 23, "#a8a8a8", true);
const css = "@keyframes up{from{transform:translateY(40px)}}.up{animation:up .7s cubic-bezier(.2,.9,.3,1) both}@keyframes tw{50%{opacity:.1}}.tw{animation:tw 4s ease-in-out infinite}@keyframes bl{0%,60%{opacity:1}65%,92%{opacity:.15}97%{opacity:1}}.bl{animation:bl 7s linear infinite}@keyframes go{from{transform:translateX(-120px)}to{transform:translateX(1320px)}}.go{animation:go 11s linear infinite}@keyframes fl{50%{transform:translateY(-6px)}}.fl{animation:fl 6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
writeFileSync(here("../art/city.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${total} contributions in the last year, private work included. ${busiest} on the busiest day, ${active} days at it, ${streak} days in a row."><style>${css}</style><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0b0d14"/><stop offset=".62" stop-color="#141a33"/><stop offset=".8" stop-color="#2a2250"/></linearGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="26"/></clipPath></defs><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#s)"/>${sky}<g transform="translate(560 44) rotate(-14)"><g class="fl">${moon.svg}</g></g><path fill="#1d2140" d="${far}"/>${city}
<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#101010"/><rect y="${GROUND}" width="${W}" height="5" fill="#3a3f4b"/><rect y="${GROUND + 5}" width="${W}" height="56" fill="#1c1e24"/><path stroke="#f4f4f4" stroke-width="3" stroke-dasharray="26 22" opacity=".5" d="M0 ${GROUND + 34}H${W}"/><g class="go"><g transform="translate(0 ${GROUND + 27})">${car.svg}</g></g>${months}
<g transform="translate(46 40)">${big.svg}</g>${text("contributions in the last year", 46, 158, 32, "#f4f4f4")}${mine && Object.keys(mine).length || got.restrictedContributionsCount ? text("private work included", 46, 186, 23, "#a8a8a8") : ""}${stat(busiest, "on the busiest day", 800)}${stat(active, "days at it", 950)}${stat(streak, "days in a row, once", 1154)}<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="25" fill="none" stroke="#fff" opacity=".14" stroke-width="2"/></g></svg>\n`);
console.log({ total, busiest, active, streak });
