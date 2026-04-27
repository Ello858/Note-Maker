import * as React from 'react';
import { ActiveView, Notebook, Note, Theme } from '../types';

interface Props {
  notebooks: Notebook[];
  notes: Note[];
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onCreateNotebook: () => void;
  onRenameNotebook: (id: string, name: string) => void;
  onDeleteNotebook: (id: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

const isSameView = (a: ActiveView, b: ActiveView): boolean => {
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (typeof a !== 'string' && typeof b !== 'string') return a.notebookId === b.notebookId;
  return false;
};

const Sidebar: React.SFC<Props> = (props) => {
  const {
    notebooks,
    notes,
    activeView,
    onSelectView,
    onCreateNotebook,
    onRenameNotebook,
    onDeleteNotebook,
    theme,
    onToggleTheme,
  } = props;

  const counts = {
    all: notes.filter(n => !n.trashed).length,
    favorites: notes.filter(n => !n.trashed && n.favorite).length,
    trash: notes.filter(n => n.trashed).length,
  };

  const notebookCount = (id: string) =>
    notes.filter(n => !n.trashed && n.notebookId === id).length;

  const handleRename = (nb: Notebook) => {
    const next = window.prompt('Rename notebook', nb.name);
    if (next && next.trim().length > 0) {
      onRenameNotebook(nb.id, next.trim());
    }
  };

  const handleDelete = (nb: Notebook) => {
    if (notebooks.length <= 1) {
      window.alert('Keep at least one notebook.');
      return;
    }
    const ok = window.confirm(
      `Delete notebook "${nb.name}"? Notes inside will move to your first remaining notebook.`,
    );
    if (ok) onDeleteNotebook(nb.id);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">N</div>
        <div className="sidebar-brand">
          <div className="sidebar-title">Notes</div>
          <div className="sidebar-subtitle">Think it. Write it.</div>
        </div>
        <button
          type="button"
          className="icon-btn theme-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
          )}
        </button>
      </div>

      <nav className="sidebar-section">
        <div className="sidebar-section-label">Library</div>
        <ul className="sidebar-list">
          <li>
            <button
              type="button"
              className={'sidebar-item' + (isSameView(activeView, 'all') ? ' is-active' : '')}
              onClick={() => onSelectView('all')}
            >
              <span className="sidebar-item-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <span className="sidebar-item-label">All Notes</span>
              <span className="sidebar-item-count">{counts.all}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className={'sidebar-item' + (isSameView(activeView, 'favorites') ? ' is-active' : '')}
              onClick={() => onSelectView('favorites')}
            >
              <span className="sidebar-item-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </span>
              <span className="sidebar-item-label">Favorites</span>
              <span className="sidebar-item-count">{counts.favorites}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className={'sidebar-item' + (isSameView(activeView, 'trash') ? ' is-active' : '')}
              onClick={() => onSelectView('trash')}
            >
              <span className="sidebar-item-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
              </span>
              <span className="sidebar-item-label">Trash</span>
              <span className="sidebar-item-count">{counts.trash}</span>
            </button>
          </li>
        </ul>
      </nav>

      <nav className="sidebar-section">
        <div className="sidebar-section-label">
          <span>Notebooks</span>
          <button
            type="button"
            className="section-add-btn"
            onClick={onCreateNotebook}
            title="New notebook"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
        <ul className="sidebar-list">
          {notebooks.map(nb => {
            const active =
              typeof activeView !== 'string' && activeView.notebookId === nb.id;
            return (
              <li key={nb.id} className="notebook-row">
                <button
                  type="button"
                  className={'sidebar-item' + (active ? ' is-active' : '')}
                  onClick={() => onSelectView({ notebookId: nb.id })}
                  onDoubleClick={() => handleRename(nb)}
                  title={nb.name + ' (double-click to rename)'}
                >
                  <span
                    className="notebook-emoji"
                    style={{ background: nb.color + '20', color: nb.color }}
                  >
                    {nb.emoji}
                  </span>
                  <span className="sidebar-item-label">{nb.name}</span>
                  <span className="sidebar-item-count">{notebookCount(nb.id)}</span>
                </button>
                <button
                  type="button"
                  className="notebook-menu-btn"
                  onClick={() => handleDelete(nb)}
                  title="Delete notebook"
                  aria-label={'Delete ' + nb.name}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <span className="kbd-hint">⌘N new · ⌘F search · ⌘E preview</span>
      </div>
    </aside>
  );
};

export default Sidebar;
