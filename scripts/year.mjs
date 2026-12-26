// Draws the last year of contributions as a small voxel city: a block of the city is a day, seven deep, a week wide.
// Runs every night in .github/workflows/year.yml. No packages: only Node and GitHub's own API.
import { readFileSync, writeFileSync } from "node:fs";
import { TONES, voxels, word } from "./voxels.mjs";

const login = process.env.LOGIN ?? "Maestro2903", here = (p) => new URL(p, import.meta.url);
const r = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ query: "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount weekday}}}}}}", variables: { login } }),
});
const cal = (await r.json()).data?.user?.contributionsCollection?.contributionCalendar;
if (!cal) throw new Error(`GitHub gave no calendar (${r.status})`); // the last picture stays

const { line } = JSON.parse(readFileSync(here("./words.json"))), W = 1200, H = 400, S = 15, STEP = 19.4, DX = 7, DY = 11, BASE = 356, LEFT = 40;
const floors = (n) => (n === 0 ? 0 : Math.min(12, Math.ceil(Math.log2(n + 1) * 2))), tone = (n) => (n > 20 ? "yellow" : n > 8 ? "orange" : n > 3 ? "pink" : "blue");
const block = (x, y, n) => {
  const h = floors(n) * S * 0.8, [front, edge, side] = TONES[tone(n)], d = [6, -6];
  let out = `<path fill="${side}" d="M${x + S} ${y}v${-h}l${d[0]} ${d[1]}v${h}z"/><path fill="${edge}" d="M${x} ${y - h}l${d[0]} ${d[1]}h${S}l${-d[0]} ${-d[1]}z"/><path fill="${front}" d="M${x} ${y}v${-h}h${S}v${h}z"/>`;
  for (let f = 1; f < floors(n); f++) out += `<path stroke="${edge}" stroke-width="1" d="M${x} ${y - f * S * 0.8}h${S}"/>`;
  return out;
};
for (const [mode, ink, floor] of [["light", "#101010", "#dfe3ee"], ["dark", "#f4f4f4", "#262b36"]]) {
  let city = "";
  cal.weeks.forEach((w, i) => {
    let col = "";
    for (const day of [...w.contributionDays].sort((a, b) => b.weekday - a.weekday)) {
      const x = +(LEFT + i * STEP + day.weekday * DX).toFixed(1), y = BASE - day.weekday * DY;
      col += `<path fill="${floor}" d="M${x} ${y}h${S}l6 -6h${-S}z"/>` + (day.contributionCount ? block(x, y, day.contributionCount) : "");
    }
    city += `<g class="w" style="animation-delay:${(i * 0.025).toFixed(3)}s">${col}</g>`;
  });
  const n = voxels(word(String(cal.totalContributions)), mode === "dark" ? "pink" : "blue", { size: 12 }), k = 0.34;
  writeFileSync(here(`../assets/year-${mode}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${cal.totalContributions} contributions in the last year"><style>@keyframes up{from{transform:translateY(26px)}}.w{animation:up .5s ease-out both}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><g transform="translate(40 20)">${n.svg}</g><path transform="translate(${40 + n.w + 18} 76) scale(${k})" fill="${ink}" d="${line.d}"/>${city}</svg>\n`);
}
console.log(cal.totalContributions, "contributions,", cal.weeks.length, "weeks");
