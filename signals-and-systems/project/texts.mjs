// Every English text the lesson can show: { fixed: from the page, code: from lesson.js }. Used by test.mjs. Run alone to print them.
import { readFileSync } from "node:fs";
export function codeTexts() {
  const s = ["lesson.js", "live.js", "labs.js", "finish.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n"), out = new Set(), tidy = (t) => t.trim().replace(/\s+/g, " ");
  for (const m of s.matchAll(/\btx\(("(?:[^"\\]|\\.)*")\)/g)) out.add(tidy(JSON.parse(m[1])));
  for (const m of s.matchAll(/\btx\(pauseId[^;]*?;/g)) for (const q of m[0].matchAll(/"([A-Z][^"]+)"/g)) out.add(q[1]);
  for (const m of s.matchAll(/\btx`/g)) { let i = m.index + 3, n = 0, k = ""; while (s[i] !== "`") { if (s[i] === "$" && s[i + 1] === "{") { let d = 1, tick = 0; i += 2; while (d) { if (s[i] === "`") tick++; if (s[i] === "{") d++; if (s[i] === "}") d--; i++; } k += `{${n++}}`; } else k += s[i++]; } out.add(tidy(k)); }
  for (const t of ["Another hint", "Show the working", "Listen", "Hear the input", "Hear the output", "Play", "Stop", "Start the rig", "Pause the rig", "Zero", "Pole", "Test me", "Explore", "Check", "New numbers", "Show me", "It goes up", "It goes down", "It stays the same", "Exercise", "Exercises", "Example", "Section", "Right.", "Not this time.", "Hear the original", "Hear it filtered", "Hear the message", "Hear the receiver", "Now", "and"]) out.add(t);
  return [...out];
}
if (process.argv[1]?.endsWith("texts.mjs")) codeTexts().forEach((t) => console.log(t));
