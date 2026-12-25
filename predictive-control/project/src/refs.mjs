import { NUMBER } from "./problems.mjs";
// "@id" in any text becomes "Problem 4.3"; functions keep working and get the same treatment
const swap = (s) => s.replace(/@(\w+)/g, (m, id) => (NUMBER[id] ? `Problem ${NUMBER[id]}` : m));
export const numbered = (x) => typeof x === "string" ? swap(x) : typeof x === "function" ? (...a) => numbered(x(...a)) : Array.isArray(x) ? x.map(numbered) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, numbered(v)])) : x;
