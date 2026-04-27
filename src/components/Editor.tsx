import * as React from 'react';
import { Note, Notebook, EditorMode, Stroke } from '../types';
import {
  renderMarkdown,
  wrapSelection,
  prefixLines,
  countWords,
  readingMinutes,
} from '../markdown';
import { extractTags } from '../storage';
import DrawSurface, { ActiveTool } from './DrawSurface';
import DrawToolbar, { PEN_COLORS, PEN_WIDTHS, HIGHLIGHTER_COLORS, HIGHLIGHTER_WIDTHS } from './DrawToolbar';

interface Props {
  note: Note | null;
  notebooks: Notebook[];
  saved: boolean;
  showPreview: boolean;
  onTogglePreview: () => void;
  onUpdateTitle: (id: string, title: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onUpdateStrokes: (id: string, strokes: Stroke[]) => void;
  onChangeMode: (id: string, mode: EditorMode) => void;
  onChangeNotebook: (id: string, notebookId: string) => void;
  onToggleFavorite: (id: string) => void;
  onTrashNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onExport: (id: string) => void;
  onTagClick: (tag: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
}

interface State {
  drawTool: ActiveTool;
  drawColor: string;
  drawWidth: number;
  redoStack: Stroke[];
}

const LOGICAL_WIDTH = 800;

const formatLong = (iso: string): string => {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

class Editor extends React.Component<Props, State> {
  surfaceRef = React.createRef<DrawSurface>();
  lastNoteId: string | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      drawTool: 'pen',
      drawColor: PEN_COLORS[0],
      drawWidth: PEN_WIDTHS[1],
      redoStack: [],
    };
  }

  componentDidMount() {
    this.adjustHeight();
    if (this.props.note) {
      this.lastNoteId = this.props.note.id;
    }
  }

  componentDidUpdate(prevProps: Props) {
    const noteId = this.props.note ? this.props.note.id : null;
    if (noteId !== this.lastNoteId) {
      this.lastNoteId = noteId;
      this.setState({ redoStack: [] });
    }
    if (
      !prevProps.note ||
      !this.props.note ||
      prevProps.note.id !== this.props.note.id ||
      prevProps.note.text !== this.props.note.text
    ) {
      this.adjustHeight();
    }
  }

  adjustHeight = () => {
    const ta = this.props.textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  }

  // ---------- text editing helpers ----------
  applyEdit = (
    fn: (text: string, start: number, end: number) =>
      { text: string; selectionStart: number; selectionEnd: number },
  ) => {
    const ta = this.props.textareaRef.current;
    if (!ta || !this.props.note) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const result = fn(this.props.note.text, start, end);
    this.props.onUpdateText(this.props.note.id, result.text);
    requestAnimationFrame(() => {
      if (this.props.textareaRef.current) {
        this.props.textareaRef.current.focus();
        this.props.textareaRef.current.setSelectionRange(
          result.selectionStart,
          result.selectionEnd,
        );
      }
    });
  }

  bold = () => this.applyEdit((t, s, e) => wrapSelection(t, s, e, '**', '**', 'bold text'));
  italic = () => this.applyEdit((t, s, e) => wrapSelection(t, s, e, '*', '*', 'italic text'));
  code = () => this.applyEdit((t, s, e) => wrapSelection(t, s, e, '`', '`', 'code'));
  strike = () => this.applyEdit((t, s, e) => wrapSelection(t, s, e, '~~', '~~', 'strikethrough'));
  h1 = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '# '));
  h2 = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '## '));
  h3 = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '### '));
  bulletList = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '- '));
  numberedList = () =>
    this.applyEdit((t, s, e) => prefixLines(t, s, e, (i) => `${i + 1}. `));
  quote = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '> '));
  checklist = () => this.applyEdit((t, s, e) => prefixLines(t, s, e, '- [ ] '));
  link = () =>
    this.applyEdit((t, s, e) => wrapSelection(t, s, e, '[', '](https://)', 'link text'));

  handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const meta = e.metaKey || e.ctrlKey;
    if (meta && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      this.bold();
    } else if (meta && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      this.italic();
    } else if (e.key === 'Tab' && !meta) {
      e.preventDefault();
      this.applyEdit((t, s) => ({
        text: t.slice(0, s) + '  ' + t.slice(s),
        selectionStart: s + 2,
        selectionEnd: s + 2,
      }));
    } else if (e.key === 'Enter') {
      const ta = e.currentTarget;
      const cursor = ta.selectionStart;
      const text = ta.value;
      const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
      const currentLine = text.slice(lineStart, cursor);
      const bullet = currentLine.match(/^(\s*)([-*]|\d+\.)\s(\[ \] |\[x\] )?/);
      if (bullet && this.props.note) {
        const restOfLine = text.slice(cursor).split('\n')[0];
        if (restOfLine.trim() === '' && currentLine.replace(bullet[0], '').trim() === '') {
          e.preventDefault();
          const newText = text.slice(0, lineStart) + text.slice(cursor);
          this.props.onUpdateText(this.props.note.id, newText);
          requestAnimationFrame(() => {
            if (this.props.textareaRef.current) {
              this.props.textareaRef.current.setSelectionRange(lineStart, lineStart);
            }
          });
          return;
        }
        e.preventDefault();
        let prefix = bullet[1] + bullet[2] + ' ';
        if (bullet[3]) prefix += '[ ] ';
        if (/^\d+\./.test(bullet[2])) {
          const num = parseInt(bullet[2], 10);
          prefix = bullet[1] + (num + 1) + '. ';
          if (bullet[3]) prefix += '[ ] ';
        }
        const insert = '\n' + prefix;
        const newText = text.slice(0, cursor) + insert + text.slice(cursor);
        if (this.props.note) {
          this.props.onUpdateText(this.props.note.id, newText);
          const newPos = cursor + insert.length;
          requestAnimationFrame(() => {
            if (this.props.textareaRef.current) {
              this.props.textareaRef.current.setSelectionRange(newPos, newPos);
            }
          });
        }
      }
    }
  }

  // ---------- drawing tool state ----------
  selectDrawTool = (t: ActiveTool) => {
    if (t === 'pen') {
      this.setState({ drawTool: t, drawColor: PEN_COLORS[0], drawWidth: PEN_WIDTHS[1] });
    } else if (t === 'highlighter') {
      this.setState({ drawTool: t, drawColor: HIGHLIGHTER_COLORS[0], drawWidth: HIGHLIGHTER_WIDTHS[1] });
    } else {
      this.setState({ drawTool: t });
    }
  }
  selectDrawColor = (c: string) => this.setState({ drawColor: c });
  selectDrawWidth = (w: number) => this.setState({ drawWidth: w });

  handleStrokesChange = (newStrokes: Stroke[]) => {
    if (!this.props.note) return;
    this.setState({ redoStack: [] });
    this.props.onUpdateStrokes(this.props.note.id, newStrokes);
  }

  handleUndo = () => {
    if (!this.props.note) return;
    const strokes = this.props.note.strokes || [];
    if (strokes.length === 0) return;
    const last = strokes[strokes.length - 1];
    this.setState({ redoStack: [...this.state.redoStack, last] });
    this.props.onUpdateStrokes(this.props.note.id, strokes.slice(0, -1));
  }

  handleRedo = () => {
    if (!this.props.note) return;
    const stack = this.state.redoStack;
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    this.setState({ redoStack: stack.slice(0, -1) });
    this.props.onUpdateStrokes(this.props.note.id, [...(this.props.note.strokes || []), next]);
  }

  handleClearDrawing = () => {
    if (!this.props.note) return;
    if ((this.props.note.strokes || []).length === 0) return;
    if (!window.confirm('Clear all drawing on this note?')) return;
    this.setState({ redoStack: [] });
    this.props.onUpdateStrokes(this.props.note.id, []);
  }

  handleExportPng = () => {
    if (!this.surfaceRef.current || !this.props.note) return;
    const safe = (this.props.note.title || 'drawing').replace(/[^\w\s.-]+/g, '').trim() || 'drawing';
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-paper').trim() || '#fefcf6';
    this.surfaceRef.current.exportPng(bg, `${safe}.png`);
  }

  render() {
    const {
      note, notebooks, saved, showPreview, onTogglePreview,
      onUpdateTitle, onUpdateText, onChangeMode, onChangeNotebook,
      onToggleFavorite, onTrashNote, onRestoreNote, onPermanentDelete,
      onExport, onTagClick, textareaRef,
    } = this.props;

    if (!note) {
      return (
        <div className="editor-empty">
          <div className="editor-empty-emoji">📓</div>
          <div className="editor-empty-title">No note selected</div>
          <div className="editor-empty-sub">
            Pick a note from the list or create a new one to start writing.
          </div>
        </div>
      );
    }

    const nb = notebooks.find(n => n.id === note.notebookId);
    const tags = extractTags(note.text);
    const wc = countWords(note.text);
    const rm = readingMinutes(wc);
    const isTrashed = note.trashed;
    const mode: EditorMode = note.mode || 'text';
    const isDraw = mode === 'draw';
    const strokes = note.strokes || [];
    const { drawTool, drawColor, drawWidth, redoStack } = this.state;

    return (
      <div className="editor">
        <header className="editor-header">
          <div className="editor-meta">
            <div className="editor-breadcrumb">
              {nb && (
                <span
                  className="editor-notebook-pill"
                  style={{ background: nb.color + '20', color: nb.color }}
                >
                  <span className="notebook-emoji-inline">{nb.emoji}</span>
                  {nb.name}
                </span>
              )}
              <span className="editor-date">{formatLong(note.updatedAt)}</span>
              <span className={'save-pill' + (saved ? ' is-visible' : '')}>
                <span className="save-dot" />
                Saved
              </span>
            </div>
            <input
              type="text"
              className="editor-title-input"
              value={note.title}
              placeholder="Untitled"
              disabled={isTrashed}
              onChange={e => onUpdateTitle(note.id, e.target.value)}
              spellCheck={false}
            />
          </div>

          <div className="editor-actions">
            <div className="mode-toggle" role="tablist" aria-label="Editor mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isDraw}
                className={'mode-toggle-btn' + (!isDraw ? ' is-active' : '')}
                onClick={() => onChangeMode(note.id, 'text')}
                disabled={isTrashed}
                title="Type mode"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="4 7 4 4 20 4 20 7" />
                  <line x1="9" y1="20" x2="15" y2="20" />
                  <line x1="12" y1="4" x2="12" y2="20" />
                </svg>
                Type
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isDraw}
                className={'mode-toggle-btn' + (isDraw ? ' is-active' : '')}
                onClick={() => onChangeMode(note.id, 'draw')}
                disabled={isTrashed}
                title="Draw mode"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 19l7-7 3 3-7 7-3-3z" />
                  <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                  <line x1="2" y1="2" x2="7.586" y2="7.586" />
                  <circle cx="11" cy="11" r="2" />
                </svg>
                Draw
              </button>
            </div>
            <select
              className="notebook-picker"
              value={note.notebookId}
              disabled={isTrashed}
              onChange={e => onChangeNotebook(note.id, e.target.value)}
              title="Move to notebook"
            >
              {notebooks.map(n => (
                <option key={n.id} value={n.id}>
                  {n.emoji} {n.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={'icon-btn' + (note.favorite ? ' is-active-star' : '')}
              onClick={() => onToggleFavorite(note.id)}
              title={note.favorite ? 'Unfavorite' : 'Favorite'}
              disabled={isTrashed}
            >
              <svg viewBox="0 0 24 24" fill={note.favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
            <button
              type="button"
              className={'icon-btn' + (showPreview ? ' is-active' : '')}
              onClick={onTogglePreview}
              title="Toggle preview (⌘E)"
              disabled={isTrashed || isDraw}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onExport(note.id)}
              title="Export as Markdown"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
            {isTrashed ? (
              <>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => onRestoreNote(note.id)}
                >
                  Restore
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    if (window.confirm('Permanently delete this note?')) {
                      onPermanentDelete(note.id);
                    }
                  }}
                >
                  Delete forever
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  if (window.confirm('Move this note to trash?')) {
                    onTrashNote(note.id);
                  }
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
                Delete
              </button>
            )}
          </div>
        </header>

        {!isTrashed && (
          isDraw ? (
            <DrawToolbar
              tool={drawTool}
              color={drawColor}
              width={drawWidth}
              onSelectTool={this.selectDrawTool}
              onSelectColor={this.selectDrawColor}
              onSelectWidth={this.selectDrawWidth}
              onUndo={this.handleUndo}
              onRedo={this.handleRedo}
              onClear={this.handleClearDrawing}
              onExportPng={this.handleExportPng}
              canUndo={strokes.length > 0}
              canRedo={redoStack.length > 0}
            />
          ) : (
            <div className="format-toolbar">
              <button type="button" onClick={this.h1} title="Heading 1"><strong>H1</strong></button>
              <button type="button" onClick={this.h2} title="Heading 2"><strong>H2</strong></button>
              <button type="button" onClick={this.h3} title="Heading 3"><strong>H3</strong></button>
              <span className="toolbar-sep" />
              <button type="button" onClick={this.bold} title="Bold (⌘B)"><strong>B</strong></button>
              <button type="button" onClick={this.italic} title="Italic (⌘I)"><em>I</em></button>
              <button type="button" onClick={this.strike} title="Strikethrough"><s>S</s></button>
              <button type="button" onClick={this.code} title="Inline code"><code>{'</>'}</code></button>
              <span className="toolbar-sep" />
              <button type="button" onClick={this.bulletList} title="Bulleted list">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
                  <circle cx="3.5" cy="6" r="1" /><circle cx="3.5" cy="12" r="1" /><circle cx="3.5" cy="18" r="1" />
                </svg>
              </button>
              <button type="button" onClick={this.numberedList} title="Numbered list">1.</button>
              <button type="button" onClick={this.checklist} title="Checklist">☐</button>
              <button type="button" onClick={this.quote} title="Quote">”</button>
              <button type="button" onClick={this.link} title="Link">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </button>
            </div>
          )
        )}

        <div className={'editor-body' + (showPreview && !isDraw ? ' is-split' : '')}>
          <div className="page-host">
            <div className="page">
              <textarea
                ref={textareaRef}
                className="page-text"
                value={note.text}
                placeholder="Start writing your note..."
                disabled={isTrashed}
                onChange={e => onUpdateText(note.id, e.target.value)}
                onKeyDown={this.handleKeyDown}
                spellCheck={true}
                style={{ pointerEvents: isDraw ? 'none' : 'auto' }}
              />
              <DrawSurface
                ref={this.surfaceRef}
                strokes={strokes}
                onChangeStrokes={this.handleStrokesChange}
                tool={drawTool}
                color={drawColor}
                width={drawWidth}
                active={isDraw && !isTrashed}
                logicalWidth={LOGICAL_WIDTH}
              />
            </div>
          </div>
          {showPreview && !isDraw && (
            <div
              className="markdown-preview"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(note.text) }}
            />
          )}
        </div>

        <footer className="editor-footer">
          <div className="footer-stats">
            <span>{wc} {wc === 1 ? 'word' : 'words'}</span>
            <span>·</span>
            <span>{strokes.length} {strokes.length === 1 ? 'stroke' : 'strokes'}</span>
            <span>·</span>
            <span>{rm} min read</span>
          </div>
          {tags.length > 0 && (
            <div className="footer-tags">
              {tags.map(t => (
                <button
                  key={t}
                  type="button"
                  className="tag-chip clickable"
                  onClick={() => onTagClick(t)}
                  title={`Filter by #${t}`}
                >
                  #{t}
                </button>
              ))}
            </div>
          )}
        </footer>
      </div>
    );
  }
}

export default Editor;
