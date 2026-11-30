# Localization module contract

`core.js` owns persisted preference, document direction, text selection and message interpolation. `catalogs.js` owns the existing sidebar/startup catalogs. `messages.en.js` maps normalized static Arabic UI copy to English. The old `utils/language.js` and `utils/locale.js` paths are compatibility exports.

`ui.js` parses source template fragments, never arbitrary mounted customer content. Expressions are opaque slots. The `html` tag translates static text and known accessibility attributes; it leaves IDs, event handlers, values, styles, scripts and user data intact. The caller still escapes untrusted HTML. `message` handles plain labels with values. Placeholder counts must match.

Browser comment ranges and attribute records retain both copies for switching open modal copy without rebuilding form controls. `renderSystemText` is limited to exact catalogued modal titles. `controller.js` retains edited portal custom elements using a one-time `__centrlyLocaleReconnect` flag so their reconnect callbacks preserve drafts; an open dialog returns to the modal layer. It restores drafts and selected files around route renders and uses the current persisted preference for later async renders.

New UI copy must use these helpers and ship with English text. Existing explicit bilingual renderers remain supported and must be tested in both languages. The AST check catches untagged static Arabic markup, missing catalog entries, invalid placeholders, direct preference writes and syntax errors. It does not prove every data-dependent branch is translated: include representative fixtures for changed branches.

Checks:
- `node scripts/check-localization.cjs`
- `node --test apps/tutoring/tests/localization-module.test.mjs`
- `node scripts/check-localization-routes.cjs` (offline Chromium/WebKit mobile fixtures)

Never use production messaging or customer records as test fixtures.
