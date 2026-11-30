# Localization rules

Every change to Centerly UI must preserve both Arabic and English.

- `apps/web/src/i18n` owns the language preference, direction, catalogs, formatting helpers and switching behavior. Use its exports; never write `centrly_locale` directly.
- Use `html` tagged templates for static Arabic UI markup, `markup` for fixed HTML strings, `t` for fixed labels and `message` for labels containing values. Add English catalog entries in the same change. Existing bilingual `localize(ar, en)` calls remain supported.
- Interpolated student names, group names, written content, passwords, URLs and API data are opaque. Do not translate arbitrary DOM text or recursively translate customer data. Escape user HTML with the existing escaping helpers.
- Keep persisted values, weekday schedule comparisons, API identifiers and outbound WhatsApp templates independent of UI language. Translate only their displayed labels.
- Preserve drafts, selected files, focus and role-specific sessions when changing language. Async renders must use the current locale.
- Run `node scripts/check-localization.cjs` and the relevant locale tests for every UI change. For changes to switching or shared markup, also run `scripts/check-localization-routes.cjs` with the configured Playwright runtime. Do not remove assertions or exempt new UI strings to pass the checks.
- Stamp all module imports and rebuild portal entries before release. Keep the root and deployed teacher-platform sample copies identical.
