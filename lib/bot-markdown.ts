/**
 * Bot-bubble Markdown. Text is escaped before any tag is added, so the only
 * HTML in the result is the tags this function writes: p, br, ul, ol, li,
 * strong, em, and http(s) or same-site links. Keep public/widget.js
 * parseMarkdown in step; tests/bot-markdown.test.ts compares the two.
 */

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X"
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return entity;
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(url: string): string | null {
  const raw = decodeEntities(url).trim();
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw
      .replace(/'/g, "%27")
      .replace(/"/g, "%22")
      .replace(/</g, "%3C")
      .replace(/>/g, "%3E")
      .replace(/&/g, "&amp;");
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href
      .replace(/'/g, "%27")
      .replace(/"/g, "%22")
      .replace(/</g, "%3C")
      .replace(/>/g, "%3E")
      .replace(/&/g, "&amp;");
  } catch {
    return null;
  }
}

function applyInline(value: string): string {
  const links: { label: string; href: string }[] = [];
  let text = value.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, url: string) => {
    const href = safeHref(url);
    if (!href) return label;
    links.push({ label, href });
    return `\u0000${links.length - 1}\u0000`;
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  text = text.replace(/_([^_]+)_/g, "<em>$1</em>");
  return text.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => {
    const link = links[Number(index)];
    return `<a href="${link.href}" target="_blank" rel="noopener noreferrer">${link.label}</a>`;
  });
}

function isBullet(line: string): string | null {
  const match = line.match(/^ {0,3}[-*+•]\s+(.+)$/);
  return match ? match[1] : null;
}

function isNumbered(line: string): string | null {
  const match = line.match(/^ {0,3}\d+[.)]\s+(.+)$/);
  return match ? match[1] : null;
}

export function renderBotMarkdown(input: string): string {
  if (!input) return "";
  const source = escapeHtml(decodeEntities(input).replace(/\u0000/g, "")).replace(/\r\n?/g, "\n");
  const lines = source.split("\n");
  const html: string[] = [];
  let index = 0;

  while (index < lines.length) {
    if (lines[index] === "") {
      index += 1;
      continue;
    }

    const bullet = isBullet(lines[index]);
    const numbered = isNumbered(lines[index]);
    if (bullet !== null || numbered !== null) {
      const ordered = numbered !== null;
      const items: string[] = [];
      while (index < lines.length) {
        const item = ordered ? isNumbered(lines[index]) : isBullet(lines[index]);
        if (item === null) break;
        items.push(`<li>${applyInline(item)}</li>`);
        index += 1;
      }
      html.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index] !== "" && isBullet(lines[index]) === null && isNumbered(lines[index]) === null) {
      paragraph.push(applyInline(lines[index]));
      index += 1;
    }
    html.push(`<p>${paragraph.join("<br>")}</p>`);
  }

  return html.join("");
}
