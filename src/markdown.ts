import { marked } from 'marked';

marked.setOptions({
  gfm: true,
  breaks: true,
});

export const renderMarkdown = (md: string): string => {
  if (!md) return '';
  try {
    return marked.parse(md) as string;
  } catch {
    return escapeHtml(md);
  }
};

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export interface SelectionResult {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

export const wrapSelection = (
  text: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder = '',
): SelectionResult => {
  const selected = text.slice(start, end) || placeholder;
  const newText = text.slice(0, start) + before + selected + after + text.slice(end);
  return {
    text: newText,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + selected.length,
  };
};

export const prefixLines = (
  text: string,
  start: number,
  end: number,
  prefix: string | ((index: number) => string),
): SelectionResult => {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  let lineEnd = text.indexOf('\n', end);
  if (lineEnd === -1) lineEnd = text.length;
  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const transformed = lines
    .map((line, i) => (typeof prefix === 'string' ? prefix : prefix(i)) + line)
    .join('\n');
  const newText = text.slice(0, lineStart) + transformed + text.slice(lineEnd);
  return {
    text: newText,
    selectionStart: lineStart,
    selectionEnd: lineStart + transformed.length,
  };
};

export const countWords = (text: string): number => {
  if (!text) return 0;
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
};

export const readingMinutes = (wordCount: number): number => {
  return Math.max(1, Math.ceil(wordCount / 220));
};

export const titleFromText = (text: string): string => {
  if (!text) return 'Untitled';
  const firstLine = text.split('\n').find(l => l.trim().length > 0);
  if (!firstLine) return 'Untitled';
  return firstLine
    .replace(/^#+\s*/, '')
    .replace(/[*_`>]/g, '')
    .trim()
    .slice(0, 80) || 'Untitled';
};
