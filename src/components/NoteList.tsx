import * as React from 'react';
import { Note, Notebook, ActiveView, SortBy } from '../types';
import { extractTags } from '../storage';

interface Props {
  notes: Note[];
  notebooks: Notebook[];
  activeView: ActiveView;
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  sortBy: SortBy;
  onSortChange: (s: SortBy) => void;
  onToggleFavorite: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  activeTag: string | null;
  onClearTag: () => void;
}

const viewTitle = (view: ActiveView, notebooks: Notebook[]): string => {
  if (view === 'all') return 'All Notes';
  if (view === 'favorites') return 'Favorites';
  if (view === 'trash') return 'Trash';
  const nb = notebooks.find(n => n.id === view.notebookId);
  return nb ? nb.name : 'Notes';
};

const formatDate = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  });
};

const previewOf = (text: string): string => {
  if (!text) return 'No content yet';
  const lines = text.split('\n');
  const idx = lines.findIndex((l, i) => i > 0 && l.trim().length > 0);
  const candidate = idx > 0 ? lines.slice(idx).join(' ') : text;
  return candidate.replace(/[#*_>`~\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 110) || 'No content yet';
};

const NoteList: React.SFC<Props> = (props) => {
  const {
    notes,
    notebooks,
    activeView,
    activeNoteId,
    onSelectNote,
    onCreateNote,
    query,
    onQueryChange,
    sortBy,
    onSortChange,
    onToggleFavorite,
    onRestoreNote,
    onPermanentDelete,
    searchInputRef,
    activeTag,
    onClearTag,
  } = props;

  const isTrashView = activeView === 'trash';

  return (
    <div className="note-list-pane">
      <div className="note-list-header">
        <div className="note-list-title-row">
          <h2 className="note-list-title">{viewTitle(activeView, notebooks)}</h2>
          {!isTrashView && (
            <button
              type="button"
              className="icon-btn primary"
              onClick={onCreateNote}
              title="New note (⌘N)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          )}
        </div>

        <div className="search-wrapper">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            className="search-input"
            placeholder="Search notes"
            value={query}
            onChange={e => onQueryChange(e.target.value)}
          />
        </div>

        <div className="list-toolbar">
          <div className="sort-pill">
            <span>Sort</span>
            <select
              value={sortBy}
              onChange={e => onSortChange(e.target.value as SortBy)}
            >
              <option value="updated">Recently edited</option>
              <option value="created">Newest first</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
          {activeTag && (
            <button type="button" className="tag-chip removable" onClick={onClearTag}>
              <span>#{activeTag}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <ul className="note-list">
        {notes.length === 0 && (
          <li className="note-list-empty">
            <div className="empty-illustration">📝</div>
            <div className="empty-title">No notes here</div>
            <div className="empty-sub">
              {isTrashView
                ? 'Deleted notes will appear here.'
                : 'Create your first note to get started.'}
            </div>
          </li>
        )}
        {notes.map(note => {
          const nb = notebooks.find(n => n.id === note.notebookId);
          const tags = extractTags(note.text).slice(0, 3);
          return (
            <li
              key={note.id}
              className={'note-card' + (note.id === activeNoteId ? ' is-active' : '')}
              onClick={() => onSelectNote(note.id)}
            >
              <div className="note-card-top">
                <div className="note-card-title">{note.title || 'Untitled'}</div>
                {!isTrashView && (
                  <button
                    type="button"
                    className={'star-btn' + (note.favorite ? ' is-active' : '')}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(note.id);
                    }}
                    title={note.favorite ? 'Remove favorite' : 'Add to favorites'}
                  >
                    <svg viewBox="0 0 24 24" fill={note.favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                )}
              </div>
              <div className="note-card-meta">
                <span>{formatDate(note.updatedAt)}</span>
                {nb && (
                  <span className="note-card-notebook">
                    <span
                      className="notebook-dot"
                      style={{ background: nb.color }}
                    />
                    {nb.name}
                  </span>
                )}
              </div>
              <div className="note-card-preview">{previewOf(note.text)}</div>
              {tags.length > 0 && (
                <div className="note-card-tags">
                  {tags.map(t => (
                    <span key={t} className="tag-chip small">#{t}</span>
                  ))}
                </div>
              )}
              {isTrashView && (
                <div className="note-card-trash-actions">
                  <button
                    type="button"
                    className="text-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestoreNote(note.id);
                    }}
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    className="text-btn danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Permanently delete this note?')) {
                        onPermanentDelete(note.id);
                      }
                    }}
                  >
                    Delete forever
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default NoteList;
