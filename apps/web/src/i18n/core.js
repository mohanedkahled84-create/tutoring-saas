import { englishMessages } from "./messages.en.js?v=9.99.63";
import { createLocalePreference } from "./preference.js?v=9.99.63";
const state = (globalThis.__centrlyLocaleState ||= { fallback: "ar" });
function storage(name) { try { return globalThis[name]; } catch { return null; } }
function preference() {
  const local = storage('localStorage'), tab = storage('sessionStorage');
  // Shared across versioned module instances, while allowing host storage adapters.
  if (!state.preference || state.storage !== local || state.tabStorage !== tab) {
    state.storage = local; state.tabStorage = tab;
    state.preference = createLocalePreference({storage:local, tabStorage:tab, fallback:state.fallback});
  }
  return state.preference;
}
export function getLocale() {
  return state.fallback = preference().get();
}
export function applyLocale(locale = getLocale(), doc = globalThis.document) {
  const next = locale === "en" ? "en" : "ar";
  if (doc?.documentElement) {
    doc.documentElement.lang = next;
    doc.documentElement.dir = next === "en" ? "ltr" : "rtl";
  }
  return next;
}
export function setLocale(locale, doc = globalThis.document) {
  state.fallback = preference().set(locale);
  applyLocale(state.fallback, doc);
  return state.fallback;
}
export const localize = (ar, en) => (getLocale() === "en" ? en : ar);
export const formatLocale = () => (getLocale() === "en" ? "en-EG" : "ar-EG");
const missing = (globalThis.__centrlyMissingMessages ||= new Set());
export const missingMessages = () => [...missing];
export function t(source, locale = getLocale()) {
  if (
    locale === "en" &&
    /[\u0600-\u06ff]/.test(source) &&
    !Object.hasOwn(englishMessages, source)
  )
    missing.add(source);
  return locale === "en" ? englishMessages[source] ?? source : source;
}

export function message(strings, ...values) {
  const key = strings
    .reduce((s, part, i) => s + (i ? "{" + (i - 1) + "}" : "") + part, "")
    .replace(/\s+/g, " ")
    .trim();
  return t(key).replace(/\{(\d+)\}/g, (_, i) =>
    String(values[Number(i)] ?? ""),
  );
}
