// Draws the last year of contributions as a record: a bar for each day, clockwise from the top, longer when there was more.
// Runs every few minutes in .github/workflows/year.yml. No packages: only Node and GitHub's own API.
import { readFileSync, writeFileSync } from "node:fs";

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

const f1 = (n) => +n.toFixed(1), words = json("./words.json"), W = 1200, H = 780, CX = 392, CY = 390, DISC = 218, FROM = 252, LONG = 108;
const text = (key, x, y, size, fill, a = 0) => { const o = words[key], k = size / 100; return `<path transform="translate(${f1(x - o.w * k * a)} ${y}) scale(${k})" fill="${fill}" d="${o.d}"/>`; };
const wide = (n, size) => [...String(n)].reduce((a, c) => a + words["n" + c].w * size * 0.0088, 0);
const number = (n, x, y, size, fill, a = 0) => { let at = x - wide(n, size) * a; return [...String(n)].map((c) => { const o = words["n" + c], p = `<path transform="translate(${f1(at)} ${f1(y)}) scale(${(size * 0.0088).toFixed(3)} ${size / 100})" fill="${fill}" d="${o.d}"/>`; at += o.w * size * 0.0088; return p; }).join(""); };
const spot = (turn, r) => [CX + Math.sin(turn * 2 * Math.PI) * r, CY - Math.cos(turn * 2 * Math.PI) * r].map((n) => n.toFixed(1)).join(" "); // a turn of 0 is the top

const LEVELS = [["#3f6bff", 0], ["#b06bff", 3], ["#ff77cd", 7], ["#ff5f04", 14], ["#ffd23f", 25]], level = (n) => LEVELS.findLast(([, from]) => n >= from)[0];
let quiet = "", bars = "", months = "", flag = "";
days.forEach(({ date, n }, i) => {
  const a = (i + 0.1) / days.length, b = (i + 0.9) / days.length, mid = (i + 0.5) / days.length;
  if (date.endsWith("-01") && i < days.length - 12) { const o = words[["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][+date.slice(5, 7) - 1]], t = (i + 14) / days.length, under = t > 0.25 && t < 0.75; months += `<path transform="translate(${spot(t, 235)}) rotate(${f1(t * 360 + (under ? 180 : 0))}) translate(${f1(-o.w * 0.085)} 6) scale(.17)" fill="#a8a8a8" d="${o.d}"/>`; }
  if (!n) return void (quiet += `M${spot(a, FROM)}L${spot(b, FROM)}L${spot(b, FROM + 4)}L${spot(a, FROM + 4)}z`);
  const end = FROM + 10 + (n / busiest) ** 0.6 * LONG;
  // two waves of light go round, as the needle would
  bars += `<path class="b" style="animation-delay:${(mid * 8 - 8).toFixed(2)}s" fill="${level(n)}" d="M${spot(a, FROM)}L${spot(a, end - 2)}Q${spot(mid, end + 2)} ${spot(b, end - 2)}L${spot(b, FROM)}z"/>`;
  if (n === busiest && !flag) { const [x, y] = spot(mid, end + 24).split(" ").map(Number); flag = number(n, x, y + 10, 30, "#f4f4f4", 0.5); }
});
let grooves = ""; for (let r = 104; r < DISC - 6; r += 5.5) grooves += `<circle cx="${CX}" cy="${CY}" r="${r}"/>`;
const shine = (from, to) => `<path d="M${CX} ${CY}L${spot(from, DISC - 3)}A${DISC - 3} ${DISC - 3} 0 0 1 ${spot(to, DISC - 3)}z" fill="url(#w)"/>`;
const X = 800, stat = (n, label, y) => number(n, X, y, 54, "#f4f4f4") + text(label, X + wide(n, 54) + 14, y, 33, "#b4b4b4");
const css = "@keyframes b{0%,14%,100%{opacity:1}5%{opacity:.35}}.b{animation:b 8s linear infinite}@keyframes sp{to{transform:rotate(360deg)}}.sp{transform-origin:" + `${CX}px ${CY}px` + ";animation:sp 8s linear infinite}@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
writeFileSync(here("../art/record.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${total} contributions in the last year, private work included. ${busiest} on the busiest day, ${active} days at it, ${streak} days in a row."><style>${css}</style><defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.3" fill="#8ea6ff" opacity=".22"/></pattern><radialGradient id="w" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${DISC}"><stop offset=".4" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".07"/></radialGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="26"/></clipPath></defs><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#101010"/><rect width="${W}" height="${H}" fill="url(#d)"/>
<circle cx="${CX}" cy="${CY}" r="${DISC}" fill="#050505" stroke="#3a3a3a" stroke-width="2"/><g fill="none" stroke="#fff" stroke-opacity=".09">${grooves}</g>${shine(0.06, 0.15)}${shine(0.56, 0.65)}
<circle cx="${CX}" cy="${CY}" r="92" fill="#ff77cd"/><g class="sp"><circle cx="${CX}" cy="${CY}" r="84" fill="none" stroke="#101010" stroke-width="2" stroke-dasharray="60 468" stroke-linecap="round"/><circle cx="${CX}" cy="${CY}" r="84" fill="none" stroke="#101010" stroke-width="2" stroke-dasharray="60 468" stroke-dashoffset="-264" stroke-linecap="round"/></g><path transform="translate(${CX - 54} ${CY - 56}) scale(.39)" fill="#101010" d="${words.logo.d}"/>${text("Side A", CX, CY + 48, 30, "#101010", 0.5)}<circle cx="${CX}" cy="${CY}" r="7" fill="#101010"/>
<path fill="#4a4a4a" d="${quiet}"/>${bars}${months}${flag}
${number(total, X - 4, 236, 190, "#f4f4f4")}${text("contributions in the last year", X, 292, 38, "#f4f4f4")}${Object.keys(mine).length || got.restrictedContributionsCount ? text("private work included", X, 330, 30, "#a8a8a8") : ""}<rect x="${X}" y="368" width="354" height="2" fill="#fff" opacity=".2"/>
${stat(busiest, "on the busiest day", 446)}${stat(active, "days at it", 516)}${stat(streak, "days in a row, once", 586)}<rect x="${X}" y="624" width="354" height="2" fill="#fff" opacity=".2"/>${text("quiet", X, 680, 30, "#a8a8a8")}${LEVELS.map(([c], i) => `<rect x="${X + 76 + i * 30}" y="658" width="22" height="26" rx="11" fill="${c}"/>`).join("")}${text("loud", X + 236, 680, 30, "#a8a8a8")}
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="25" fill="none" stroke="#fff" opacity=".14" stroke-width="2"/></g></svg>\n`);
console.log({ total, busiest, active, streak });
