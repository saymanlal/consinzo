import React from "react";

/**
 * Renders the small Markdown subset used by challenge briefs (headings, paragraphs, lists,
 * tables, fenced code, inline code, bold, italic and links) as real elements, so a reader
 * sees a formatted page instead of raw `##` and backtick markup. Nothing is injected as
 * HTML: every node is a React element built from text.
 */

type ListItem = { text: string; children: ListBlock | null };
type ListBlock = { ordered: boolean; start: number; items: ListItem[] };
type Block =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; lines: string[] }
  | { kind: "code"; lang: string; code: string }
  | { kind: "list"; list: ListBlock }
  | { kind: "table"; header: string[]; rows: string[][] };

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TABLE_DIVIDER_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, "|"));
}

function parseList(lines: string[]): ListBlock {
  const first = LIST_RE.exec(lines[0]!)!;
  const baseIndent = first[1]!.length;
  const ordered = /\d/.test(first[2]!);
  const list: ListBlock = { ordered, start: ordered ? parseInt(first[2]!, 10) || 1 : 1, items: [] };
  let i = 0;
  while (i < lines.length) {
    const m = LIST_RE.exec(lines[i]!);
    if (m && m[1]!.length <= baseIndent) {
      list.items.push({ text: m[3]!, children: null });
      i += 1;
      continue;
    }
    // Deeper lines belong to the item above: either a nested list or wrapped text.
    const nested: string[] = [];
    while (i < lines.length) {
      const inner = LIST_RE.exec(lines[i]!);
      if (inner && inner[1]!.length <= baseIndent) break;
      nested.push(lines[i]!);
      i += 1;
    }
    const last = list.items[list.items.length - 1];
    if (!last) continue;
    const firstNested = nested.findIndex((l) => LIST_RE.test(l));
    const wrapped = firstNested === -1 ? nested : nested.slice(0, firstNested);
    if (wrapped.length > 0) last.text += ` ${wrapped.map((l) => l.trim()).join(" ")}`;
    if (firstNested !== -1) last.children = parseList(nested.slice(firstNested));
  }
  return list;
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const fence = /^\s*(```|~~~)\s*([\w+-]*)/.exec(line);
    if (fence) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) {
        body.push(lines[i]!);
        i += 1;
      }
      i += 1;
      blocks.push({ kind: "code", lang: fence[2] ?? "", code: body.join("\n") });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1]!.length, text: heading[2]! });
      i += 1;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && TABLE_DIVIDER_RE.test(lines[i + 1]!)) {
      const header = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim() && lines[i]!.includes("|")) {
        rows.push(splitRow(lines[i]!));
        i += 1;
      }
      blocks.push({ kind: "table", header, rows });
      continue;
    }
    if (LIST_RE.test(line)) {
      const body: string[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        if (!current.trim()) {
          // A blank line ends the list unless the list carries on right after it.
          const next = lines[i + 1];
          if (next === undefined || !(LIST_RE.test(next) || /^\s{2,}\S/.test(next))) break;
          i += 1;
          continue;
        }
        if (!LIST_RE.test(current) && !/^\s+\S/.test(current)) break;
        if (/^\s*(```|~~~)/.test(current)) break;
        body.push(current);
        i += 1;
      }
      blocks.push({ kind: "list", list: parseList(body) });
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length) {
      const current = lines[i]!;
      if (
        !current.trim() ||
        /^(#{1,6})\s+/.test(current) ||
        /^\s*(```|~~~)/.test(current) ||
        LIST_RE.test(current)
      ) {
        break;
      }
      paragraph.push(current);
      i += 1;
    }
    blocks.push({ kind: "paragraph", lines: paragraph });
  }
  return blocks;
}

const INLINE_RE =
  /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)|\*\*([^*]+?)\*\*|__([^_]+?)__|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    const key = `${keyPrefix}-${n++}`;
    if (match[2] !== undefined) {
      nodes.push(<code key={key}>{match[2]}</code>);
    } else if (match[3] !== undefined || match[4] !== undefined) {
      nodes.push(<strong key={key}>{renderInline(match[3] ?? match[4]!, key)}</strong>);
    } else if (match[5] !== undefined) {
      nodes.push(<em key={key}>{renderInline(match[5], key)}</em>);
    } else if (match[6] !== undefined && match[7] !== undefined) {
      nodes.push(
        <a key={key} href={match[7]} target="_blank" rel="noreferrer noopener">
          {match[6]}
        </a>
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function renderList(list: ListBlock, key: string): React.ReactNode {
  const items = list.items.map((item, i) => (
    <li key={`${key}-${i}`}>
      {renderInline(item.text, `${key}-${i}`)}
      {item.children ? renderList(item.children, `${key}-${i}-n`) : null}
    </li>
  ));
  return list.ordered ? (
    <ol key={key} start={list.start}>
      {items}
    </ol>
  ) : (
    <ul key={key}>{items}</ul>
  );
}

export function Markdown({
  source,
  skipTitle = false,
  className = "",
}: {
  source: string;
  /** Drop the leading `# Title`, for pages that already show the title above. */
  skipTitle?: boolean;
  className?: string;
}) {
  let blocks = parseBlocks(source);
  if (skipTitle && blocks[0]?.kind === "heading" && blocks[0].level === 1) blocks = blocks.slice(1);

  return (
    <div className={`cz-md ${className}`}>
      {blocks.map((block, i) => {
        const key = `b${i}`;
        switch (block.kind) {
          case "heading": {
            const content = renderInline(block.text, key);
            if (block.level <= 2) return <h3 key={key}>{content}</h3>;
            return <h4 key={key}>{content}</h4>;
          }
          case "code":
            return (
              <pre key={key}>
                <code>{block.code}</code>
              </pre>
            );
          case "list":
            return renderList(block.list, key);
          case "table":
            return (
              <div key={key} className="cz-md-table">
                <table>
                  <thead>
                    <tr>
                      {block.header.map((cell, c) => (
                        <th key={c} scope="col">
                          {renderInline(cell, `${key}-h${c}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c}>{renderInline(cell, `${key}-${r}-${c}`)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "paragraph":
            return (
              <p key={key}>
                {block.lines.map((line, l) => (
                  <React.Fragment key={l}>
                    {renderInline(line.trim(), `${key}-${l}`)}
                    {l < block.lines.length - 1 ? /\s{2,}$/.test(line) ? <br /> : " " : null}
                  </React.Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}

/** True when the brief already has a section with this heading (any level, any case). */
export function markdownHasSection(source: string, title: string): boolean {
  const wanted = title.trim().toLowerCase();
  return source
    .split("\n")
    .some((line) => /^#{1,6}\s+/.test(line) && line.replace(/^#{1,6}\s+/, "").trim().toLowerCase() === wanted);
}
