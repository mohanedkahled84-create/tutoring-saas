import { getLocale, t } from "./core.js?v=9.99.60";
import { englishMessages } from "./messages.en.js?v=9.99.60";
const registry = (globalThis.__centrlyUiMessages ||= {
  next: 0,
  records: new Map(),
});
const arabic = /[\u0600-\u06ff]/;
export function html(strings, ...values) {
  const source = strings.reduce(
    (text, part, i) => text + (i ? "\uE000" + (i - 1) + "\uE001" : "") + part,
    "",
  );
  const interpolate = (text) =>
    text.replace(/\uE000(\d+)\uE001/g, (_, i) =>
      String(values[Number(i)] ?? ""),
    );
  const render = (text) => {
    const slots = [];
    const key = text
      .trim()
      .replace(
        /\uE000(\d+)\uE001/g,
        (token) => "{" + (slots.push(token) - 1) + "}",
      )
      .replace(/\s+/g, " ");
    const translated = t(key, "en").replace(
      /\{(\d+)\}/g,
      (_, i) => slots[i] ?? "{" + i + "}",
    );
    return text.replace(text.trim(), translated);
  };
  let output = "",
    skip = "",
    position = 0;
  while (position < source.length) {
    if (source.startsWith("<!--", position)) {
      const close = source.indexOf("-->", position + 4),
        end = close < 0 ? source.length : close + 3;
      output += source.slice(position, end);
      position = end;
      continue;
    }
    if (source[position] === "<") {
      let end = position + 1,
        quote = "";
      for (; end < source.length; end++) {
        const ch = source[end];
        if (quote) {
          if (ch === quote) quote = "";
        } else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === ">") {
          end++;
          break;
        }
      }
      let tag = source.slice(position, end);
      const name = tag.match(/^<\/?\s*([\w-]+)/)?.[1]?.toLowerCase();
      if (/^<\//.test(tag)) {
        if (name === skip) skip = "";
      } else if (["style", "script", "textarea", "code"].includes(name))
        skip = name;
      if (!skip || name === "textarea") {
        const ids = [];
        tag = tag.replace(
          /\b(title|placeholder|aria-label|alt)=(['"])(.*?)\2/g,
          (whole, attr, q, value) => {
            if (!arabic.test(value)) return whole;
            const ar = interpolate(value),
              en = interpolate(render(value));
            if (typeof document !== "undefined") {
              const id = String(++registry.next);
              registry.records.set(id, { attr, ar, en });
              ids.push(id);
            }
            return (
              attr +
              "=" +
              q +
              (getLocale() === "en" ? render(value) : value).replaceAll(
                q,
                q === '"' ? "&quot;" : "&#39;",
              ) +
              q
            );
          },
        );
        if (ids.length)
          tag = tag.replace(
            /(\/?>)$/,
            ' data-cui-attrs="' + ids.join(" ") + '"$1',
          );
      }
      if (!skip)
        tag = tag.replace(
          /\bdir=(["'])rtl\1/g,
          (_, q) =>
            "dir=" +
            q +
            (getLocale() === "en" ? "ltr" : "rtl") +
            q +
            " data-cui-direction",
        );
      if (!skip && /\bstyle=(["'])(?:(?!\1).)*direction:\s*rtl/.test(tag)) {
        tag = tag
          .replace(
            /direction:\s*rtl/g,
            "direction:" + (getLocale() === "en" ? "ltr" : "rtl"),
          )
          .replace(/(\/?>)$/, " data-cui-style-direction$1");
      }
      output += interpolate(tag);
      position = end;
    } else {
      let end = source.indexOf("<", position);
      if (end < 0) end = source.length;
      const text = source.slice(position, end);
      if (!skip && arabic.test(text)) {
        const ar = interpolate(text),
          en = interpolate(render(text));
        if (
          typeof document !== "undefined" &&
          !/<(?:input|form|select|textarea)\b/i.test(ar)
        ) {
          const id = String(++registry.next);
          registry.records.set(id, { ar, en });
          output +=
            "<!--cui:" +
            id +
            "-->" +
            (getLocale() === "en" ? en : ar) +
            "<!--/cui:" +
            id +
            "-->";
        } else output += getLocale() === "en" ? en : ar;
      } else output += interpolate(text);
      position = end;
    }
  }
  return output;
}
export const markup = (source) => html([source]);
export function translateMountedUI(doc = globalThis.document) {
  if (!doc?.createTreeWalker) return;
  for (const node of doc.querySelectorAll("[data-cui-direction]"))
    node.dir = getLocale() === "en" ? "ltr" : "rtl";
  for (const element of doc.querySelectorAll("[data-cui-style-direction]"))
    element.style.direction = getLocale() === "en" ? "ltr" : "rtl";
  const attributeIds = [];
  for (const element of doc.querySelectorAll("[data-cui-attrs]"))
    for (const id of element.dataset.cuiAttrs.split(" ")) {
      attributeIds.push(id);
      const record = registry.records.get(id);
      if (record?.attr) {
        const decoder = doc.createElement("textarea");
        decoder.innerHTML = getLocale() === "en" ? record.en : record.ar;
        element.setAttribute(record.attr, decoder.value);
      }
    }
  const walker = doc.createTreeWalker(doc, 128),
    starts = [];
  let node;
  while ((node = walker.nextNode()))
    if (/^cui:\d+$/.test(node.data)) starts.push(node);
  for (const start of starts) {
    if (!start.isConnected) continue;
    const id = start.data.slice(4),
      record = registry.records.get(id);
    if (!record) continue;
    let end = start.nextSibling;
    while ((end && end.nodeType !== 8) || (end && end.data !== "/cui:" + id))
      end = end.nextSibling;
    if (!end) continue;
    const range = doc.createRange();
    range.setStartAfter(start);
    range.setEndBefore(end);
    range.deleteContents();
    range.insertNode(
      range.createContextualFragment(
        getLocale() === "en" ? record.en : record.ar,
      ),
    );
  }
  // Retain only mounted ranges once a render cycle has completed.
  if (registry.records.size > 5000) {
    const live = new Set([
      ...attributeIds,
      ...starts.map((node) => node.data.slice(4)),
    ]);
    for (const id of registry.records.keys())
      if (!live.has(id)) registry.records.delete(id);
  }
}

// Only fixed, catalogued system labels qualify; dynamic account content is opaque.
export function renderSystemText(source) {
  const key = Object.hasOwn(englishMessages, source)
    ? source
    : Object.keys(englishMessages).find(
        (key) => englishMessages[key] === source,
      );
  return key ? html([key]) : source;
}
