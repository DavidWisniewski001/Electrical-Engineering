// The languages of the lesson. Each content file has the same shape as content.en.mjs.
import en from "./content.en.mjs"; import es from "./content.es.mjs"; import pt from "./content.pt.mjs"; import tl from "./content.tl.mjs";
import { numbered } from "../refs.mjs";
export const LANGS = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" };
// words that differ in form from the shared text: "to" in a range, the label of the menu, "Problem 4.3" inside a sentence, and the words engraved on the machines
const EXTRA = {
  en: { to: "to", language: "Language", ref: "Problem", fig: {} },
  es: { to: "a", language: "Idioma", ref: "problema", fig: { error: "error", ripple: "rizado", flux: "flujo", amps: "amp", lag: "atraso", gain: "gan.", noise: "ruido", left: "resto", first: "princ.", second: "extra", cost: "costo" } },
  pt: { to: "a", language: "Idioma", ref: "problema", comma: true, fig: { error: "erro", ripple: "ondul.", flux: "fluxo", amps: "amp", lag: "atraso", gain: "ganho", noise: "ruído", left: "resto", first: "princ.", second: "extra", cost: "custo" } },
  tl: { to: "hanggang", language: "Wika", ref: "Problema", fig: { noise: "ingay", left: "tira", first: "main", second: "extra" } },
};
const RAW = { en, es, pt, tl }, done = {};
export const textFor = (l) => (done[l] ??= { ...numbered(RAW[l], EXTRA[l].ref), ...EXTRA[l] });
