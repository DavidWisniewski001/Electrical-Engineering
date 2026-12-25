import { NUMBER } from "./problems.mjs";
// "@id" in any text becomes "Problem 4.3", with the word for "Problem" in the language of the text; functions keep working and get the same treatment
const swap = (s, w) => s.replace(/@(\w+)/g, (m, id) => (NUMBER[id] ? `${w} ${NUMBER[id]}` : m));
export const numbered = (x, w = "Problem") => typeof x === "string" ? swap(x, w) : typeof x === "function" ? (...a) => numbered(x(...a), w) : Array.isArray(x) ? x.map((q) => numbered(q, w)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, numbered(v, w)])) : x;
