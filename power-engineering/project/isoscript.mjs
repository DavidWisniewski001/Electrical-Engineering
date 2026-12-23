// The isometric helpers (kit, iso.mjs, magkit.mjs) as one page script, so figures can be drawn in the browser.
import { readFileSync } from "node:fs";
// the isometric helpers as page script: each kit file keeps its own scope, so its names cannot clash with the page's
const mod = (f, deps = "") => { const s = readFileSync(new URL(f, import.meta.url), "utf8").replace(/export function figureSvg[^]*/, "").replace(/^import .*\n/gm, ""), n = [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]); return `(() => { ${deps}\n${s.replace(/^export \{.*\n?/gm, "").replace(/^export /gm, "")}\nreturn {${n}}; })()`; };
export const isoScript = () => `const ISO = (() => { const k = ${mod("kit/iso-kit.mjs")}, G = ${mod("kit/lathe.mjs", "const { cameraOf, iso, pathOf } = k;")}, { world } = ${mod("iso.mjs")}, { parts } = ${mod("magkit.mjs")}; return { k, G, world, parts }; })();`;
