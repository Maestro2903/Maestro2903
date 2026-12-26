// Draws the latest commits to my public repositories as the back of a record sleeve.
// Runs every few minutes in .github/workflows/year.yml. No packages: only Node and GitHub's own API.
import { readFileSync, writeFileSync } from "node:fs";

const login = process.env.LOGIN ?? "Maestro2903", ROWS = 5, here = (p) => new URL(p, import.meta.url), L = JSON.parse(readFileSync(here("./letters.json")));
const r = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ query: "query($login:String!){user(login:$login){repositories(first:10,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name defaultBranchRef{target{... on Commit{history(first:10){nodes{oid committedDate message author{user{login}}}}}}}}}}}", variables: { login } }),
});
const repos = (await r.json()).data?.user?.repositories?.nodes;
if (!repos) throw new Error(`GitHub gave no repositories (${r.status})`); // the last picture stays

const tracks = repos.filter((p) => p.name !== login) // this page is drawn by a robot; its commits are not news
  .flatMap((p) => (p.defaultBranchRef?.target.history.nodes ?? []).filter((c) => c.author?.user?.login === login).map((c) => ({ repo: p.name, at: new Date(c.committedDate), title: c.message.split("\n")[0].trim() })))
  .sort((a, b) => b.at - a.at).slice(0, ROWS);
if (!tracks.length) throw new Error("No commits to show");

const W = 1200, TOP = 196, ROW = 92, H = TOP + tracks.length * ROW + 40, INK = "#101010", PAPER = "#ff77cd", used = new Map();
const known = (f, s) => [...s].filter((c) => L[f + c]), wide = (f, s, size) => known(f, s).reduce((a, c) => a + L[f + c].w, 0) * size / 100;
const glyph = (f, c) => { const k = f + c; if (!used.has(k)) used.set(k, "g" + used.size); return used.get(k); };
/** words, letter by letter; `a` is 0 to start at x and 1 to end there */
const text = (f, s, x, y, size, fill = INK, a = 0) => { let at = 0; const k = size / 100, g = known(f, s).map((c) => { const u = c === " " ? "" : `<use href="#${glyph(f, c)}" x="${+at.toFixed(1)}"/>`; at += L[f + c].w; return u; }).join(""); return `<g fill="${fill}" transform="translate(${(x - at * k * a).toFixed(1)} ${y}) scale(${k})">${g}</g>`; };
const fit = (f, s, size, room) => { if (wide(f, s, size) <= room) return s; let t = s; while (t && wide(f, t + "…", size) > room) t = t.slice(0, -1); return t.replace(/[\s,.;:]+$/, "") + "…"; };
const when = (d, o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...o }).format(d);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const rows = tracks.map(({ repo, at, title }, i) => {
  const y = TOP + i * ROW, clock = when(at, { hour: "2-digit", minute: "2-digit" }), date = when(at, { day: "numeric", month: "short" }).toUpperCase();
  return `<rect x="48" y="${y}" width="${W - 96}" height="2" fill="${INK}" opacity=".85"/>${text("b", "B" + (i + 1), 48, y + 58, 40)}${text("s", fit("s", title, 36, 850), 136, y + 46, 36)}${text("m", repo.toUpperCase(), 136, y + 74, 18)}${text("b", clock, W - 48, y + 46, 30, INK, 1)}${text("m", date, W - 48, y + 74, 18, INK, 1)}`;
}).join("\n");
const body = `${text("b", "SIDE B", 46, 122, 104)}${text("s", "the latest commits", W - 48, 122, 40, INK, 1)}\n${rows}`;
const defs = [...used].map(([k, id]) => `<path id="${id}" d="${L[k].d}"/>`).join("");
writeFileSync(here("../art/tracks.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc("The latest commits: " + tracks.map((t) => `${t.repo}, ${t.title}`).join("; "))}"><defs>${defs}</defs><rect width="${W}" height="${H}" rx="26" fill="${PAPER}"/>\n${body}</svg>\n`);
console.log(tracks.map((t) => `${t.at.toISOString()} ${t.repo}: ${t.title}`).join("\n"));
