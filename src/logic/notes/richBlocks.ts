export type RichBlockType =
  | 'paragraph'
  | 'h1'
  | 'h2'
  | 'bullet'
  | 'numbered'
  | 'code';

export type InlineFormat = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
};

export type RichSpan = InlineFormat & {
  text: string;
};

export type RichNoteBlock = {
  id: string;
  type: RichBlockType;
  spans: RichSpan[];
};

export const EMPTY_INLINE_FORMAT: InlineFormat = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
};

let blockCounter = 0;
export function createBlockId(): string {
  blockCounter += 1;
  return `blk_${Date.now()}_${blockCounter}`;
}

export function createEmptyBlock(
  type: RichBlockType = 'paragraph'
): RichNoteBlock {
  return {
    id: createBlockId(),
    type,
    spans: [],
  };
}

export function getBlockPlainText(block: RichNoteBlock): string {
  return block.spans.map((s) => s.text).join('');
}

function sameFormat(a: InlineFormat, b: InlineFormat): boolean {
  return (
    a.bold === b.bold &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.strike === b.strike
  );
}

export function normalizeSpans(spans: RichSpan[]): RichSpan[] {
  const merged: RichSpan[] = [];
  for (const span of spans) {
    if (!span.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && sameFormat(prev, span)) {
      prev.text += span.text;
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
}

type StyledChar = InlineFormat & { ch: string };

function spansToChars(spans: RichSpan[]): StyledChar[] {
  const chars: StyledChar[] = [];
  for (const span of spans) {
    for (let i = 0; i < span.text.length; i += 1) {
      chars.push({
        ch: span.text[i],
        bold: span.bold,
        italic: span.italic,
        underline: span.underline,
        strike: span.strike,
      });
    }
  }
  return chars;
}

function charsToSpans(chars: StyledChar[]): RichSpan[] {
  const spans: RichSpan[] = [];
  for (const item of chars) {
    const prev = spans[spans.length - 1];
    if (prev && sameFormat(prev, item)) {
      prev.text += item.ch;
    } else {
      spans.push({
        text: item.ch,
        bold: item.bold,
        italic: item.italic,
        underline: item.underline,
        strike: item.strike,
      });
    }
  }
  return spans;
}

/**
 * Applies a plain-text edit to a styled span list by diffing common prefix/suffix,
 * preserving existing styles on untouched characters and applying `activeFormat`
 * ONLY to newly inserted characters.
 */
export function applyTextEditToSpans(
  prevSpans: RichSpan[],
  nextText: string,
  activeFormat: InlineFormat
): RichSpan[] {
  const prevChars = spansToChars(prevSpans);
  const prevText = prevChars.map((c) => c.ch).join('');
  if (prevText === nextText) return prevSpans;

  let prefix = 0;
  const minLen = Math.min(prevText.length, nextText.length);
  while (prefix < minLen && prevText[prefix] === nextText[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    prevText[prevText.length - 1 - suffix] ===
      nextText[nextText.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const insertedStr = nextText.slice(prefix, nextText.length - suffix);
  const insertedChars: StyledChar[] = [];
  for (let i = 0; i < insertedStr.length; i += 1) {
    insertedChars.push({ ch: insertedStr[i], ...activeFormat });
  }

  const nextChars = [
    ...prevChars.slice(0, prefix),
    ...insertedChars,
    ...prevChars.slice(prevChars.length - suffix),
  ];

  return charsToSpans(nextChars);
}

/**
 * Toggles an inline style on a selected character range [start, end).
 */
export function toggleFormatOnRange(
  spans: RichSpan[],
  start: number,
  end: number,
  field: keyof InlineFormat
): { spans: RichSpan[]; nextValue: boolean } {
  const chars = spansToChars(spans);
  const safeStart = Math.max(0, Math.min(start, chars.length));
  const safeEnd = Math.max(safeStart, Math.min(end, chars.length));
  if (safeStart === safeEnd) {
    return { spans, nextValue: false };
  }

  let allSet = true;
  for (let i = safeStart; i < safeEnd; i += 1) {
    if (!chars[i][field]) {
      allSet = false;
      break;
    }
  }
  const nextValue = !allSet;
  for (let i = safeStart; i < safeEnd; i += 1) {
    chars[i] = { ...chars[i], [field]: nextValue };
  }

  return { spans: charsToSpans(chars), nextValue };
}

export function splitSpansByNewline(spans: RichSpan[]): RichSpan[][] {
  const lines: RichSpan[][] = [[]];
  for (const span of spans) {
    const parts = span.text.split('\n');
    for (let i = 0; i < parts.length; i += 1) {
      if (i > 0) lines.push([]);
      if (parts[i]) {
        lines[lines.length - 1].push({
          text: parts[i],
          bold: span.bold,
          italic: span.italic,
          underline: span.underline,
          strike: span.strike,
        });
      }
    }
  }
  return lines.map(normalizeSpans);
}

export function getFormatAtCursor(
  spans: RichSpan[],
  cursorIndex: number
): InlineFormat {
  const chars = spansToChars(spans);
  if (chars.length === 0) return EMPTY_INLINE_FORMAT;
  const idx = Math.max(0, Math.min(cursorIndex - 1, chars.length - 1));
  const c = chars[idx];
  return {
    bold: c.bold,
    italic: c.italic,
    underline: c.underline,
    strike: c.strike,
  };
}

const INLINE_TOKEN_REGEX =
  /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|`[^`]+`)/g;

function parseInlineSpans(raw: string): RichSpan[] {
  if (!raw) return [];
  const parts = raw.split(INLINE_TOKEN_REGEX);
  const spans: RichSpan[] = [];

  for (const part of parts) {
    if (!part) continue;
    let text = part;
    let bold = false;
    let italic = false;
    let underline = false;
    let strike = false;

    let changed = true;
    while (changed) {
      changed = false;
      if (text.startsWith('**') && text.endsWith('**') && text.length > 4) {
        bold = true;
        text = text.slice(2, -2);
        changed = true;
      } else if (
        text.startsWith('__') &&
        text.endsWith('__') &&
        text.length > 4
      ) {
        underline = true;
        text = text.slice(2, -2);
        changed = true;
      } else if (
        text.startsWith('~~') &&
        text.endsWith('~~') &&
        text.length > 4
      ) {
        strike = true;
        text = text.slice(2, -2);
        changed = true;
      } else if (
        text.startsWith('*') &&
        text.endsWith('*') &&
        !text.startsWith('**') &&
        text.length > 2
      ) {
        italic = true;
        text = text.slice(1, -1);
        changed = true;
      } else if (
        text.startsWith('`') &&
        text.endsWith('`') &&
        text.length > 2
      ) {
        text = text.slice(1, -1);
        changed = true;
      }
    }

    spans.push({ text, bold, italic, underline, strike });
  }

  return normalizeSpans(spans);
}

export function parseMarkdownToBlocks(markdown: string): RichNoteBlock[] {
  if (!markdown) return [createEmptyBlock()];

  const lines = markdown.split('\n');
  return lines.map((rawLine) => {
    let type: RichBlockType = 'paragraph';
    let content = rawLine;

    if (content.startsWith('## ')) {
      type = 'h2';
      content = content.slice(3);
    } else if (content.startsWith('# ')) {
      type = 'h1';
      content = content.slice(2);
    } else if (content.startsWith('- ') || content.startsWith('* ')) {
      type = 'bullet';
      content = content.slice(2);
    } else if (/^\d+\.\s/.test(content)) {
      type = 'numbered';
      content = content.replace(/^\d+\.\s/, '');
    } else if (
      content.startsWith('`') &&
      content.endsWith('`') &&
      content.length >= 2 &&
      !content.slice(1, -1).includes('`')
    ) {
      type = 'code';
      content = content.slice(1, -1);
    }

    return {
      id: createBlockId(),
      type,
      spans:
        type === 'code'
          ? content
            ? [{ text: content, ...EMPTY_INLINE_FORMAT }]
            : []
          : parseInlineSpans(content),
    };
  });
}

function serializeSpanToMarkdown(span: RichSpan): string {
  if (!span.text) return '';
  // Keep leading/trailing spaces outside markdown markers so `**word** next` parses cleanly.
  const leadMatch = span.text.match(/^\s*/);
  const trailMatch = span.text.match(/\s*$/);
  const lead = leadMatch ? leadMatch[0] : '';
  const trail = trailMatch ? trailMatch[0] : '';
  const core = span.text.slice(lead.length, span.text.length - trail.length);
  if (!core) return span.text;

  let out = core;
  if (span.strike) out = `~~${out}~~`;
  if (span.underline) out = `__${out}__`;
  if (span.italic) out = `*${out}*`;
  if (span.bold) out = `**${out}**`;
  return `${lead}${out}${trail}`;
}

export function serializeBlocksToMarkdown(blocks: RichNoteBlock[]): string {
  let numIndex = 0;

  return blocks
    .map((block) => {
      if (block.type === 'numbered') {
        numIndex += 1;
      } else {
        numIndex = 0;
      }

      const content =
        block.type === 'code'
          ? getBlockPlainText(block)
            ? `\`${getBlockPlainText(block)}\``
            : ''
          : block.spans.map(serializeSpanToMarkdown).join('');

      if (block.type === 'h1') return `# ${content}`;
      if (block.type === 'h2') return `## ${content}`;
      if (block.type === 'bullet') return `- ${content}`;
      if (block.type === 'numbered') return `${numIndex}. ${content}`;
      return content;
    })
    .join('\n');
}
