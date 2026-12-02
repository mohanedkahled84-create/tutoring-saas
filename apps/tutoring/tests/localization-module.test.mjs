import test from "node:test";
import assert from "node:assert/strict";
import { getLocale, setLocale, message, t } from "../../web/src/i18n/core.js";
import { html, markup } from "../../web/src/i18n/ui.js";

test("locale persists, applies direction and falls back safely when storage is unavailable", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let stored = "ar";
  const doc = { documentElement: {} };
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      writable: true,
      value: { getItem: () => stored, setItem: (_, value) => (stored = value) },
    });
    setLocale("en", doc);
    assert.equal(getLocale(), "en");
    assert.deepEqual(doc.documentElement, { lang: "en", dir: "ltr" });
    setLocale("ar", doc);
    assert.equal(getLocale(), "ar");
    globalThis.localStorage = {
      getItem() {
        throw Error("blocked");
      },
      setItem() {
        throw Error("blocked");
      },
    };
    setLocale("en", doc);
    assert.equal(getLocale(), "en");
    setLocale("ar", doc);
    assert.equal(getLocale(), "ar");
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

test("source-aware translation leaves Arabic customer content, identifiers and values intact", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let stored = "en";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: { getItem: () => stored, setItem: (_, value) => (stored = value) },
  });
  try {
    setLocale("en");
    const name = "اسم الطالب الخاص";
    const content = html`<section dir="rtl">
      <h2>اسم الطالب</h2>
      <p>${name}</p>
      <input value="حاضر" placeholder="اسم الطالب" />
      <script>
        const value = "اسم الطالب";
      </script>
    </section>`;
    assert.match(content, /<h2>Student name<\/h2>/);
    assert.match(content, new RegExp("<p>" + name + "</p>"));
    assert.match(content, /value="حاضر"/);
    assert.match(content, /placeholder="Student name"/);
    assert.match(content, /const value\s*=\s*['"]اسم الطالب['"]/);
    assert.match(content, /dir="ltr"/);
    assert.equal(message`المقاعد: ${2} / ${30}`, "Seats: 2 / 30");
    assert.equal(
      markup("<!-- Today's classes --> <span>اسم الطالب</span>"),
      "<!-- Today's classes --> <span>Student name</span>"
    );
    setLocale("ar");
    assert.equal(t("اسم الطالب"), "اسم الطالب");
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});
