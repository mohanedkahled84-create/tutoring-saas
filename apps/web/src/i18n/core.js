import { englishMessages } from "./messages.en.js?v=9.99.51";
const key = "centrly_locale";
const state = (globalThis.__centrlyLocaleState ||= { fallback: "ar" });
export function getLocale() {
  try {
    if (state.volatile) return state.fallback;
    const value = localStorage.getItem(key);
    return value === "en" || value === "ar" ? value : state.fallback;
  } catch {
    return state.fallback;
  }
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
  state.fallback = locale === "en" ? "en" : "ar";
  try {
    localStorage.setItem(key, state.fallback);
    state.volatile = false;
  } catch {
    state.volatile = true;
  }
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
