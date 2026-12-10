'use client';

import React, { Fragment } from 'react';

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const BLOCKED_TAGS_WITH_CONTENT = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'object',
  'embed',
  'iframe',
  'form',
]);

const TABLE_STRUCTURAL_TAGS = new Set([
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'colgroup',
]);

const ALLOWED_TAGS = new Set([
  'a',
  'abbr',
  'article',
  'aside',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'details',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'ins',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'section',
  'small',
  'span',
  'strike',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'u',
  'ul',
  'var',
  'wbr',
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  middot: '·',
  bull: '•',
};

export function decodeHtmlEntities(text: string): string {
  if (!text || !text.includes('&')) return text;
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    const lower = entity.toLowerCase();
    return lower in NAMED_ENTITIES ? NAMED_ENTITIES[lower] : full;
  });
}

function normalizeIncomingHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // If HTML tags were stored entity-escaped (e.g. "&lt;b&gt;word&lt;/b&gt;"), unescape them first
  if (!trimmed.includes('<') && /&lt;\/?[a-z][^&]*&gt;/i.test(trimmed)) {
    return decodeHtmlEntities(trimmed);
  }
  return trimmed;
}

function isSafeUrl(url: string): boolean {
  const cleaned = url.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (!cleaned) return false;
  if (
    cleaned.startsWith('javascript:') ||
    cleaned.startsWith('vbscript:') ||
    cleaned.startsWith('data:text/html')
  ) {
    return false;
  }
  return true;
}

const ALLOWED_STYLE_PROPS = new Set([
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
  'color',
  'background-color',
  'text-align',
  'font-size',
]);

function parseInlineStyle(styleText: string): React.CSSProperties | undefined {
  if (!styleText) return undefined;
  const styleObj: Record<string, string> = {};
  for (const decl of styleText.split(';')) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!ALLOWED_STYLE_PROPS.has(prop) || !val) continue;
    if (/url\s*\(|expression\s*\(/i.test(val)) continue;
    const camelProp = prop.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    styleObj[camelProp] = val;
  }
  return Object.keys(styleObj).length > 0 ? (styleObj as React.CSSProperties) : undefined;
}

function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!attrString) return attrs;
  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrString)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    if (name.startsWith('on')) continue;
    attrs[name] = decodeHtmlEntities(value);
  }
  return attrs;
}

interface HtmlNode {
  type: 'text' | 'element';
  text?: string;
  tag?: string;
  attrs?: Record<string, string>;
  children?: HtmlNode[];
}

function tokenizeAndBuildTree(html: string): HtmlNode[] {
  const root: HtmlNode = { type: 'element', tag: 'root', children: [] };
  const stack: HtmlNode[] = [root];

  const tagRegex = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)(\s+(?:[^"'<>]|"[^"]*"|'[^']*')*)?\s*\/?>/g;
  let lastIndex = 0;
  let blockedDepth = 0;
  let blockedTagName = '';
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(html)) !== null) {
    const fullMatch = match[0];
    const matchIndex = match.index;

    if (matchIndex > lastIndex && blockedDepth === 0) {
      const textChunk = html.slice(lastIndex, matchIndex);
      const parentTag = stack[stack.length - 1].tag;
      const isTableWhitespace =
        parentTag && TABLE_STRUCTURAL_TAGS.has(parentTag) && /^\s+$/.test(textChunk);
      if (textChunk && !isTableWhitespace) {
        stack[stack.length - 1].children!.push({
          type: 'text',
          text: decodeHtmlEntities(textChunk),
        });
      }
    }

    lastIndex = tagRegex.lastIndex;

    // Skip HTML comments
    if (fullMatch.startsWith('<!--')) {
      continue;
    }

    const isClosing = fullMatch.startsWith('</');
    const tag = match[1].toLowerCase();
    const attrString = match[2] || '';
    const isSelfClosing = fullMatch.endsWith('/>') || VOID_TAGS.has(tag);

    if (blockedDepth > 0) {
      if (tag === blockedTagName) {
        if (isClosing) {
          blockedDepth -= 1;
          if (blockedDepth === 0) blockedTagName = '';
        } else if (!isSelfClosing) {
          blockedDepth += 1;
        }
      }
      continue;
    }

    if (!isClosing && BLOCKED_TAGS_WITH_CONTENT.has(tag)) {
      if (!isSelfClosing) {
        blockedDepth = 1;
        blockedTagName = tag;
      }
      continue;
    }

    if (isClosing) {
      // Pop up to matching open tag if present on stack
      for (let i = stack.length - 1; i >= 1; i -= 1) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const node: HtmlNode = {
      type: 'element',
      tag,
      attrs: parseAttributes(attrString),
      children: [],
    };

    // Auto-close unclosed <p> or <li> when a sibling opens
    const currentTag = stack[stack.length - 1].tag;
    if ((tag === 'p' && currentTag === 'p') || (tag === 'li' && currentTag === 'li')) {
      stack.pop();
    }

    stack[stack.length - 1].children!.push(node);

    if (!isSelfClosing) {
      stack.push(node);
    }
  }

  if (lastIndex < html.length && blockedDepth === 0) {
    const trailing = html.slice(lastIndex);
    const parentTag = stack[stack.length - 1].tag;
    const isTableWhitespace =
      parentTag && TABLE_STRUCTURAL_TAGS.has(parentTag) && /^\s+$/.test(trailing);
    if (trailing && !isTableWhitespace) {
      stack[stack.length - 1].children!.push({
        type: 'text',
        text: decodeHtmlEntities(trailing),
      });
    }
  }

  return root.children || [];
}

function buildReactProps(tag: string, attrs: Record<string, string>, key: string): Record<string, unknown> {
  const props: Record<string, unknown> = { key };

  if (attrs.id) props.id = attrs.id;
  if (attrs.title) props.title = attrs.title;
  if (attrs.class) props.className = attrs.class;
  if (attrs.dir) props.dir = attrs.dir;
  if (attrs.lang) props.lang = attrs.lang;

  if (attrs.style) {
    const parsedStyle = parseInlineStyle(attrs.style);
    if (parsedStyle) props.style = parsedStyle;
  }

  if (tag === 'b' || tag === 'strong') {
    const existingClass = typeof props.className === 'string' ? `${props.className} ` : '';
    props.className = `${existingClass}font-bold text-[#14100E]`;
  }

  if (tag === 'a' && attrs.href && isSafeUrl(attrs.href)) {
    props.href = attrs.href;
    const isExternal = /^https?:\/\//i.test(attrs.href);
    if (isExternal || attrs.target === '_blank') {
      props.target = '_blank';
      props.rel = 'noopener noreferrer';
    }
  }

  if (tag === 'img' && attrs.src && isSafeUrl(attrs.src)) {
    props.src = attrs.src;
    props.alt = attrs.alt ?? '';
    if (attrs.width) props.width = attrs.width;
    if (attrs.height) props.height = attrs.height;
    props.loading = 'lazy';
  }

  if ((tag === 'td' || tag === 'th') && attrs.colspan) {
    const colSpan = Number.parseInt(attrs.colspan, 10);
    if (Number.isFinite(colSpan) && colSpan > 1) props.colSpan = colSpan;
  }
  if ((tag === 'td' || tag === 'th') && attrs.rowspan) {
    const rowSpan = Number.parseInt(attrs.rowspan, 10);
    if (Number.isFinite(rowSpan) && rowSpan > 1) props.rowSpan = rowSpan;
  }
  if (tag === 'ol' && attrs.start) {
    const start = Number.parseInt(attrs.start, 10);
    if (Number.isFinite(start)) props.start = start;
  }

  return props;
}

function renderNodes(nodes: HtmlNode[], prefix = 'n'): React.ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${prefix}-${idx}`;
    if (node.type === 'text') {
      return <Fragment key={key}>{node.text}</Fragment>;
    }

    const tag = node.tag || 'span';
    const children = node.children && node.children.length > 0 ? renderNodes(node.children, key) : null;

    if (!ALLOWED_TAGS.has(tag)) {
      return children ? <Fragment key={key}>{children}</Fragment> : null;
    }

    const props = buildReactProps(tag, node.attrs || {}, key);

    if (VOID_TAGS.has(tag)) {
      return React.createElement(tag, props);
    }

    return React.createElement(tag, props, children);
  });
}

export function convertHtmlToReact(rawHtml: string): React.ReactNode {
  const normalized = normalizeIncomingHtml(rawHtml);
  if (!normalized) return null;
  const tree = tokenizeAndBuildTree(normalized);
  return renderNodes(tree);
}

interface BlogHtmlContentProps {
  html?: string | null;
  className?: string;
  as?: 'div' | 'p' | 'span' | 'fragment';
}

export default function BlogHtmlContent({
  html,
  className = '',
  as = 'div',
}: BlogHtmlContentProps) {
  if (!html || typeof html !== 'string') return null;

  const content = convertHtmlToReact(html);
  if (!content) return null;

  if (as === 'fragment') {
    return <>{content}</>;
  }

  const Tag = as;
  return <Tag className={className}>{content}</Tag>;
}
