/**
 * A remark plugin for the entries in src/content. It gives each heading an id that a link can jump to, and
 * adds `export const reading = { minutes, headings }` to the entry's module, which src/lib/content.ts reads.
 * The ids and the headings list come from the same walk, so a table of contents always matches the page.
 *
 * It is plain JavaScript because the MDX loader imports it with Node, not through the bundler.
 */

const WORDS_PER_MINUTE = 220;

// Parts of a page that a visitor does not read as prose: code blocks, imports and exports,
// and {expressions}, which include {/* comments */}. A JSX tag's name and props are not text nodes.
const unread = new Set(["code", "mdxjsEsm", "mdxFlowExpression", "mdxTextExpression"]);

/** The text of a node without its unread parts, its children joined by `separator`. */
function textOf(node, separator) {
  if (unread.has(node.type)) return "";
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  return (node.children ?? []).map((child) => textOf(child, separator)).join(separator);
}

function headingsIn(node) {
  return node.type === "heading" ? [node] : (node.children ?? []).flatMap(headingsIn);
}

/** A URL fragment for a heading's text, such as "how-it-is-built". Keeps letters of any script, such as ä. */
function slug(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s+/g, "-") || "section";
}

/** An estree expression for a plain value made of objects, arrays, strings and numbers. */
function toEstree(value) {
  if (Array.isArray(value)) return { type: "ArrayExpression", elements: value.map(toEstree) };
  if (typeof value !== "object") return { type: "Literal", value };
  const properties = Object.entries(value).map(([key, v]) => ({
    type: "Property",
    kind: "init",
    key: { type: "Identifier", name: key },
    value: toEstree(v),
    computed: false,
    method: false,
    shorthand: false,
  }));
  return { type: "ObjectExpression", properties };
}

export default function remarkReading() {
  return (tree) => {
    // Joined with spaces so paragraphs don't run together; that splits "**bold**," into "bold" and ",", so count only
    // pieces with a letter or digit in them.
    const words = textOf(tree, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

    const ids = new Set();
    const headings = [];
    for (const heading of headingsIn(tree)) {
      const text = textOf(heading, "").trim();
      let id = slug(text);
      for (let n = 1; ids.has(id); n++) id = `${slug(text)}-${n}`;
      ids.add(id);
      heading.data = { ...heading.data, hProperties: { ...heading.data?.hProperties, id } };
      if (heading.depth === 2 || heading.depth === 3) headings.push({ depth: heading.depth, id, text });
    }

    const declaration = {
      type: "VariableDeclaration",
      kind: "const",
      declarations: [{ type: "VariableDeclarator", id: { type: "Identifier", name: "reading" }, init: toEstree({ minutes, headings }) }],
    };
    tree.children.push({
      type: "mdxjsEsm",
      value: "",
      data: { estree: { type: "Program", sourceType: "module", body: [{ type: "ExportNamedDeclaration", declaration, specifiers: [], source: null }] } },
    });
  };
}
