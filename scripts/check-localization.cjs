const fs = require("node:fs"),
  path = require("node:path"),
  ts = require("../apps/tutoring/node_modules/typescript");
// Static source inspection: no application, network, or customer data is executed.
(async () => {
  const root = path.resolve(__dirname, "../apps/web/src");
  const { html, markup } = await import("../apps/web/src/i18n/ui.js");
  const { t, message, missingMessages } = await import(
    "../apps/web/src/i18n/core.js"
  );
  const { englishMessages } = await import(
    "../apps/web/src/i18n/messages.en.js"
  );
  global.localStorage = { getItem: () => "en" };
  const failures = [],
    arabic = /[\u0600-\u06ff]/;
  const visitFiles = (dir) =>
    fs
      .readdirSync(dir, { withFileTypes: true })
      .flatMap((entry) =>
        entry.isDirectory()
          ? visitFiles(path.join(dir, entry.name))
          : [path.join(dir, entry.name)],
      )
      .filter((file) => file.endsWith(".js"));
  const files = [
    path.join(root, "app.js"),
    path.join(root, "parentFamily.js"),
    ...visitFiles(path.join(root, "components")),
  ];
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8"),
      tree = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.JS,
      );
    for (const diagnostic of tree.parseDiagnostics)
      failures.push(
        path.relative(root, file) +
          ": " +
          ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
      );
    function visit(node) {
      if (
        ts.isCallExpression(node) &&
        ["t", "uiText", "renderSystemText"].includes(
          node.expression.getText(tree),
        ) &&
        node.arguments.length === 1
      ) {
        const collect = (value) => {
          if (ts.isStringLiteral(value) && arabic.test(value.text))
            t(value.text, "en");
          else ts.forEachChild(value, collect);
        };
        collect(node.arguments[0]);
      }
      if (
        /(?:BasicStudentPortalView|ParentPortalView)\.js$/.test(file) &&
        ts.isStringLiteral(node) &&
        arabic.test(node.text) &&
        !node.text.includes("<")
      )
        t(node.text, "en");
      if (
        ts.isCallExpression(node) &&
        /\.(showToast|showModal)$/.test(node.expression.getText(tree)) &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0]) &&
        arabic.test(node.arguments[0].text)
      )
        failures.push(
          path.relative(root, file) + ": fixed feedback must use t / uiText.",
        );
      const label =
        path.relative(root, file) +
        ":" +
        (tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1);
      if (
        ts.isTaggedTemplateExpression(node) &&
        ["html", "message"].includes(node.tag.getText(tree))
      ) {
        const template = node.template,
          parts = ts.isTemplateExpression(template)
            ? [
                template.head.text,
                ...template.templateSpans.map((span) => span.literal.text),
              ]
            : [template.text];
        if (node.tag.getText(tree) === "html")
          html(parts, ...parts.slice(1).map((_, i) => "\uE000" + i + "\uE001"));
        else message(parts, ...parts.slice(1).map(() => ""));
      }
      if (
        ts.isCallExpression(node) &&
        ["t", "uiText"].includes(node.expression.getText(tree)) &&
        node.arguments.length === 1 &&
        ts.isStringLiteral(node.arguments[0]) &&
        arabic.test(node.arguments[0].text)
      )
        t(node.arguments[0].text, "en");
      if (
        ts.isCallExpression(node) &&
        node.expression.getText(tree) === "markup" &&
        ts.isStringLiteral(node.arguments[0])
      )
        markup(node.arguments[0].text);
      if (
        (ts.isTemplateExpression(node) ||
          ts.isNoSubstitutionTemplateLiteral(node)) &&
        !ts.isTaggedTemplateExpression(node.parent)
      ) {
        const raw = ts.isTemplateExpression(node)
          ? node.head.text +
            node.templateSpans.map((span) => span.literal.text).join("")
          : node.text;
        if (raw.includes("<") && arabic.test(raw))
          failures.push(label + ": Arabic UI markup must use html.");
      }
      if (
        ts.isStringLiteral(node) &&
        node.text.includes("<") &&
        arabic.test(node.text) &&
        !(
          ts.isCallExpression(node.parent) &&
          node.parent.expression.getText(tree) === "markup"
        )
      )
        failures.push(label + ": Arabic UI markup must use markup.");
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  for (const file of visitFiles(root)) {
    if (
      /(?:Entry|Shield)\.js$/.test(file) ||
      file.endsWith(path.join("i18n", "core.js"))
    )
      continue;
    const source = fs.readFileSync(file, "utf8");
    if (/(?:getItem|setItem|removeItem)\s*\(\s*['"]centrly_locale(?:_tab_v1)?['"]/.test(source))
      failures.push(
        path.relative(root, file) +
          ": use getLocale/setLocale; direct preference reads and writes are forbidden.",
      );
  }
  for (const [source, translation] of Object.entries(englishMessages)) {
    const slots = (value) =>
      [...value.matchAll(/\{\d+\}/g)]
        .map((match) => match[0])
        .sort()
        .join(",");
    if (!translation.trim() || slots(source) !== slots(translation))
      failures.push("Invalid translation / placeholder mismatch: " + source);
  }
  for (const source of missingMessages().filter((source) =>
    arabic.test(source),
  ))
    failures.push("Missing English translation: " + source);
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else
    console.log(
      "Localization contract passed: " +
        files.length +
        " UI files, " +
        Object.keys(englishMessages).length +
        " catalog entries.",
    );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
