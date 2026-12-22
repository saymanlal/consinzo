/**
 * Message formatting for the UI catalogs. A small subset of ICU MessageFormat:
 *
 *   Hello {name}                                        interpolation
 *   {count, plural, one {# lesson} other {# lessons}}   plurals (CLDR categories and `=N`)
 *   {role, select, admin {Admin} other {Member}}        select
 *   {points, number}                                    locale-formatted number
 *   Read the <link>docs</link>                          rich text tags (see `formatRich`)
 *
 * Braces and angle-bracket tags are reserved; there is no escaping syntax.
 */
export type MessageValue = string | number | boolean | null | undefined;
export type MessageValues = Record<string, MessageValue>;

type Node =
  | { type: "text"; value: string }
  | { type: "arg"; name: string; format?: "number" }
  | { type: "plural"; name: string; options: Record<string, Node[]> }
  | { type: "select"; name: string; options: Record<string, Node[]> }
  | { type: "pound" }
  | { type: "tag"; name: string; children: Node[] };

const TAG_OPEN = /^<([a-zA-Z][a-zA-Z0-9]*)>/;

class Parser {
  private pos = 0;
  constructor(private readonly src: string) {}

  parse(): Node[] {
    return this.parseNodes(null, false);
  }

  /** Parses until the closing `}` (inside an option), the closing tag, or the end of input. */
  private parseNodes(untilTag: string | null, inOption: boolean, inPlural = false): Node[] {
    const nodes: Node[] = [];
    let text = "";
    const flush = () => {
      if (text) nodes.push({ type: "text", value: text });
      text = "";
    };

    while (this.pos < this.src.length) {
      const ch = this.src[this.pos]!;
      if (ch === "}" && inOption) break;
      if (ch === "{") {
        const arg = this.parseArgument(inPlural);
        if (arg) {
          flush();
          nodes.push(arg);
          continue;
        }
      } else if (ch === "#" && inPlural) {
        flush();
        nodes.push({ type: "pound" });
        this.pos += 1;
        continue;
      } else if (ch === "<") {
        const rest = this.src.slice(this.pos);
        if (untilTag && rest.startsWith(`</${untilTag}>`)) break;
        const open = TAG_OPEN.exec(rest);
        if (open && this.src.includes(`</${open[1]}>`, this.pos)) {
          flush();
          this.pos += open[0].length;
          const children = this.parseNodes(open[1]!, inOption, inPlural);
          if (this.src.startsWith(`</${open[1]}>`, this.pos)) this.pos += open[1]!.length + 3;
          nodes.push({ type: "tag", name: open[1]!, children });
          continue;
        }
      }
      text += ch;
      this.pos += 1;
    }
    flush();
    return nodes;
  }

  /** Parses `{…}` at the cursor. Returns null (cursor unchanged) when it is not an argument. */
  private parseArgument(parentIsPlural: boolean): Node | null {
    const start = this.pos;
    const head = /^\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*([,}])/.exec(this.src.slice(start));
    if (!head) return null;
    const name = head[1]!;
    this.pos = start + head[0].length;
    if (head[2] === "}") return { type: "arg", name };

    const kind = /^\s*(plural|select|number)\s*([,}])/.exec(this.src.slice(this.pos));
    if (!kind) {
      this.pos = start;
      return null;
    }
    this.pos += kind[0].length;
    if (kind[1] === "number") {
      if (kind[2] !== "}") {
        this.pos = start;
        return null;
      }
      return { type: "arg", name, format: "number" };
    }
    if (kind[2] !== ",") {
      this.pos = start;
      return null;
    }

    const isPlural = kind[1] === "plural";
    const options: Record<string, Node[]> = {};
    for (;;) {
      const selector = /^\s*(=\d+|[a-zA-Z_][a-zA-Z0-9_-]*)\s*\{/.exec(this.src.slice(this.pos));
      if (!selector) break;
      this.pos += selector[0].length;
      options[selector[1]!] = this.parseNodes(null, true, isPlural || parentIsPlural);
      if (this.src[this.pos] !== "}") {
        this.pos = start;
        return null;
      }
      this.pos += 1;
    }
    const close = /^\s*\}/.exec(this.src.slice(this.pos));
    if (!close || !("other" in options)) {
      this.pos = start;
      return null;
    }
    this.pos += close[0].length;
    return isPlural ? { type: "plural", name, options } : { type: "select", name, options };
  }
}

const AST_CACHE = new Map<string, Node[]>();

function compile(message: string): Node[] {
  let ast = AST_CACHE.get(message);
  if (!ast) {
    ast = new Parser(message).parse();
    if (AST_CACHE.size > 5000) AST_CACHE.clear();
    AST_CACHE.set(message, ast);
  }
  return ast;
}

const PLURAL_RULES = new Map<string, Intl.PluralRules>();
const NUMBER_FORMATS = new Map<string, Intl.NumberFormat>();

function pluralRules(tag: string): Intl.PluralRules {
  let rules = PLURAL_RULES.get(tag);
  if (!rules) {
    rules = new Intl.PluralRules(tag);
    PLURAL_RULES.set(tag, rules);
  }
  return rules;
}

function numberFormat(tag: string): Intl.NumberFormat {
  let format = NUMBER_FORMATS.get(tag);
  if (!format) {
    format = new Intl.NumberFormat(tag);
    NUMBER_FORMATS.set(tag, format);
  }
  return format;
}

export type RichTagRenderer<T> = (children: Array<string | T>, tag: string) => T;

function render<T>(
  nodes: Node[],
  tag: string,
  values: MessageValues,
  renderTag: RichTagRenderer<T> | null,
  pound: number | null
): Array<string | T> {
  const out: Array<string | T> = [];
  const push = (value: string) => {
    const last = out.length - 1;
    if (typeof out[last] === "string") out[last] = `${out[last] as string}${value}`;
    else if (value) out.push(value);
  };

  for (const node of nodes) {
    switch (node.type) {
      case "text":
        push(node.value);
        break;
      case "pound":
        push(pound === null ? "#" : numberFormat(tag).format(pound));
        break;
      case "arg": {
        const value = values[node.name];
        if (value === undefined || value === null) push(`{${node.name}}`);
        else if (typeof value === "number" && node.format === "number") push(numberFormat(tag).format(value));
        else push(String(value));
        break;
      }
      case "plural": {
        const count = Number(values[node.name]);
        const safe = Number.isFinite(count) ? count : 0;
        const branch =
          node.options[`=${safe}`] ?? node.options[pluralRules(tag).select(safe)] ?? node.options.other ?? [];
        for (const part of render(branch, tag, values, renderTag, safe)) {
          if (typeof part === "string") push(part);
          else out.push(part);
        }
        break;
      }
      case "select": {
        const branch = node.options[String(values[node.name])] ?? node.options.other ?? [];
        for (const part of render(branch, tag, values, renderTag, pound)) {
          if (typeof part === "string") push(part);
          else out.push(part);
        }
        break;
      }
      case "tag": {
        const children = render(node.children, tag, values, renderTag, pound);
        if (renderTag) out.push(renderTag(children, node.name));
        else for (const part of children) if (typeof part === "string") push(part);
        break;
      }
    }
  }
  return out;
}

/** Formats a message to plain text. Rich text tags are dropped and their content kept. */
export function formatMessage(message: string, tag: string, values: MessageValues = {}): string {
  if (!message.includes("{") && !message.includes("<")) return message;
  return render<never>(compile(message), tag, values, null, null).join("");
}

/** Formats a message to a list of text and rendered tags, for React output. */
export function formatRich<T>(
  message: string,
  tag: string,
  values: MessageValues,
  renderTag: RichTagRenderer<T>
): Array<string | T> {
  return render(compile(message), tag, values, renderTag, null);
}

const PLURAL_CATEGORIES = new Set(["zero", "one", "two", "few", "many", "other"]);

/**
 * What a message depends on: its arguments, rich-text tags, and the branch names of every
 * `select` (which must match the values the code passes, so they are never translated).
 * `problems` lists plural branches that are not a CLDR category or `=N`. Used to verify
 * translations against English.
 */
export function messageSignature(message: string): {
  args: string[];
  tags: string[];
  selects: string[];
  problems: string[];
} {
  const args = new Set<string>();
  const tags = new Set<string>();
  const selects = new Set<string>();
  const problems: string[] = [];
  const walk = (nodes: Node[]) => {
    for (const node of nodes) {
      if (node.type === "arg") args.add(node.name);
      else if (node.type === "plural" || node.type === "select") {
        args.add(node.name);
        const branches = Object.keys(node.options);
        if (node.type === "select") selects.add(`${node.name}:${branches.sort().join("|")}`);
        else {
          for (const branch of branches) {
            if (!PLURAL_CATEGORIES.has(branch) && !/^=\d+$/.test(branch)) {
              problems.push(`plural branch "${branch}" for {${node.name}} is not a plural category`);
            }
          }
        }
        Object.values(node.options).forEach(walk);
      } else if (node.type === "tag") {
        tags.add(node.name);
        walk(node.children);
      }
    }
  };
  walk(compile(message));
  return { args: [...args].sort(), tags: [...tags].sort(), selects: [...selects].sort(), problems };
}
