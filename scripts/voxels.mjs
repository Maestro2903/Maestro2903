// Voxel drawing, as on the Maestro site: a mask of '#' cells, pushed one voxel deep in an oblique view.
export const VOXEL_FONT = {
  A: ['.##.', '#..#', '####', '#..#', '#..#'],
  B: ['###.', '#..#', '###.', '#..#', '###.'],
  C: ['.###', '#...', '#...', '#...', '.###'],
  D: ['###.', '#..#', '#..#', '#..#', '###.'],
  E: ['####', '#...', '###.', '#...', '####'],
  F: ['####', '#...', '###.', '#...', '#...'],
  G: ['.###', '#...', '#.##', '#..#', '.###'],
  H: ['#..#', '#..#', '####', '#..#', '#..#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..##', '...#', '...#', '#..#', '.##.'],
  K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
  L: ['#...', '#...', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '###.', '#...', '#...'],
  Q: ['.##.', '#..#', '#..#', '#.#.', '.#.#'],
  R: ['###.', '#..#', '###.', '#.#.', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '###.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
  V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  Z: ['####', '...#', '.##.', '#...', '####'],
  ' ': ['.', '.', '.', '.', '.'],
  '0': ['.#.', '#.#', '#.#', '#.#', '.#.'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'],
  '6': ['.##', '#..', '###', '#.#', '.#.'],
  '7': ['###', '..#', '..#', '.#.', '.#.'],
  '8': ['.#.', '#.#', '.#.', '#.#', '.#.'],
  '9': ['.#.', '#.#', '.##', '..#', '##.'],
  '?': ['##.', '..#', '.#.', '...', '.#.'],
  '!': ['#', '#', '#', '.', '#'],
  '-': ['...', '...', '###', '...', '...'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '×': ['...', '#.#', '.#.', '#.#', '...'],
};

/** front, line between voxels, right side, underside */
export const TONES = {
  blue: ["#0038ff", "#3f6bff", "#0029b8", "#001f8a"],
  pink: ["#ff77cd", "#ffa6de", "#d34fa6", "#b33e8c"],
  orange: ["#ff5f04", "#ff8a47", "#c94a03", "#a63d02"],
  yellow: ["#ffd23f", "#ffe27f", "#d4a514", "#b38a0c"],
  red: ["#e10600", "#ff4b3e", "#a80500", "#870400"],
  purple: ["#c86bff", "#dc9bff", "#9d45d6", "#8236b8"],
  dark: ["#101010", "#3a3a3a", "#707070", "#525252"],
  light: ["#ffffff", "#d3dcff", "#9fb3ff", "#7f98ff"],
  brown: ["#7a4a2b", "#94603d", "#5b341c", "#482813"],
};
const FACE = ["#3a2c06", "#4d3c12", "#241a03", "#1b1402"]; // eyes and mouths

export const word = (text) => [0, 1, 2, 3, 4].map((y) => [...text].map((c) => (VOXEL_FONT[c] ?? VOXEL_FONT[" "])[y]).join("."));

const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
/** Returns { svg, w, h, outline }. 'o' cells are drawn dark, 'x' cells in the second tone. */
export function voxels(mask, tone = "dark", { size = 10, deep = 0.5, tone2 = "red" } = {}) {
  const on = (x, y) => !!mask[y]?.[x] && mask[y][x] !== "." && mask[y][x] !== " ", s = size, d = size * deep, tones = (x, y) => (mask[y][x] === "o" ? FACE : TONES[mask[y][x] === "x" ? tone2 : tone]);
  const paint = new Map(), add = (fill, path) => paint.set(fill, (paint.get(fill) ?? "") + path), front = new Map(), lines = new Map();
  let outline = "";
  mask.forEach((row, y) => [...row].forEach((_, x) => {
    if (!on(x, y)) return;
    const [f, l, r, b] = tones(x, y), X = x * s, Y = y * s;
    if (!on(x + 1, y)) add(r, `M${X + s} ${Y}l${d} ${d}v${s}l${-d} ${-d}z`);
    if (!on(x, y + 1)) add(b, `M${X} ${Y + s}h${s}l${d} ${d}h${-s}z`);
    front.set(f, (front.get(f) ?? "") + box(X, Y, s, s));
    lines.set(l, (lines.get(l) ?? "") + box(X, Y, s, s));
    outline += box(X, Y, s, s) + `M${X + s} ${Y}l${d} ${d}v${s}h${-s}l${-d} ${-d}h${s}z`;
  }));
  const p = (m, more = "") => [...m].map(([fill, path]) => `<path fill="${fill}" d="${path}"${more}/>`).join("");
  return { svg: p(paint) + p(front) + [...lines].map(([c, path]) => `<path fill="none" stroke="${c}" stroke-width="${s / 14}" d="${path}"/>`).join(""), outline, w: Math.max(...mask.map((r) => r.length)) * s + d, h: mask.length * s + d };
}
/** A voxel drawing as a sticker: a white edge and a shadow. */
export const sticker = (v, edge = 9) => `<path d="${v.outline}" transform="translate(4 8)" fill="#000" stroke="#000" stroke-width="${edge * 2}" stroke-linejoin="round" opacity=".16"/><path d="${v.outline}" fill="#fff" stroke="#fff" stroke-width="${edge * 2}" stroke-linejoin="round"/>${v.svg}`;
