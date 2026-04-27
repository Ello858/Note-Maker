import * as React from 'react';
import './App.css';
import {
  AppData,
  ActiveView,
  Note,
  SortBy,
  Theme,
  Stroke,
  EditorMode,
} from './types';
import {
  loadData,
  saveData,
  createNote,
  createNotebook,
  filterNotesForView,
  sortNotes,
  NOTEBOOK_COLORS,
} from './storage';
import { titleFromText } from './markdown';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import Editor from './components/Editor';

interface State extends AppData {
  query: string;
  saved: boolean;
  activeTag: string | null;
}

class App extends React.Component<{}, State> {
  saveTimer: number | null = null;
  savedTimer: number | null = null;
  searchInputRef = React.createRef<HTMLInputElement>();
  textareaRef = React.createRef<HTMLTextAreaElement>();

  constructor(props: {}) {
    super(props);
    const data = loadData();
    this.state = {
      ...data,
      query: '',
      saved: false,
      activeTag: null,
    };
  }

  componentDidMount() {
    document.documentElement.setAttribute('data-theme', this.state.theme);
    window.addEventListener('keydown', this.handleGlobalKey);
  }

  componentWillUnmount() {
    window.removeEventListener('keydown', this.handleGlobalKey);
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    if (this.savedTimer) window.clearTimeout(this.savedTimer);
  }

  componentDidUpdate(_prevProps: {}, prevState: State) {
    if (prevState.theme !== this.state.theme) {
      document.documentElement.setAttribute('data-theme', this.state.theme);
    }
  }

  // ---------- persistence ----------
  persist = (showSaved = true) => {
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      const {
        notebooks, notes, theme, sortBy, activeView, activeNoteId, showPreview,
      } = this.state;
      saveData({
        notebooks, notes, theme, sortBy, activeView, activeNoteId, showPreview,
      });
      if (showSaved) {
        this.setState({ saved: true });
        if (this.savedTimer) window.clearTimeout(this.savedTimer);
        this.savedTimer = window.setTimeout(() => {
          this.setState({ saved: false });
        }, 1500);
      }
    }, 250);
  }

  // ---------- keyboard shortcuts ----------
  handleGlobalKey = (e: KeyboardEvent) => {
    const meta = e.metaKey || e.ctrlKey;
    if (!meta) return;
    const key = e.key.toLowerCase();
    if (key === 'n' && !e.shiftKey) {
      e.preventDefault();
      this.handleCreateNote();
    } else if (key === 'f') {
      e.preventDefault();
      if (this.searchInputRef.current) this.searchInputRef.current.focus();
    } else if (key === 'e') {
      e.preventDefault();
      this.setState({ showPreview: !this.state.showPreview }, () => this.persist(false));
    }
  }

  // ---------- view selection ----------
  handleSelectView = (view: ActiveView) => {
    this.setState({ activeView: view, activeTag: null }, () => this.persist(false));
  }

  // ---------- notes ----------
  handleCreateNote = () => {
    let notebookId: string;
    if (typeof this.state.activeView !== 'string') {
      notebookId = this.state.activeView.notebookId;
    } else if (this.state.notebooks.length > 0) {
      notebookId = this.state.notebooks[0].id;
    } else {
      return;
    }
    const note = createNote(notebookId);
    this.setState(
      {
        notes: [note, ...this.state.notes],
        activeNoteId: note.id,
        activeView: this.state.activeView === 'trash' ? 'all' : this.state.activeView,
      },
      () => {
        this.persist();
        if (this.textareaRef.current) {
          this.textareaRef.current.focus();
        }
      },
    );
  }

  handleSelectNote = (id: string) => {
    this.setState({ activeNoteId: id }, () => this.persist(false));
  }

  handleUpdateText = (id: string, text: string) => {
    const notes = this.state.notes.map(n => {
      if (n.id !== id) return n;
      const next: Note = {
        ...n,
        text,
        updatedAt: new Date().toISOString(),
      };
      // Auto-derive title from first line if title is "Untitled" or empty
      if (!n.title || n.title === 'Untitled') {
        next.title = titleFromText(text);
      }
      return next;
    });
    this.setState({ notes }, this.persist);
  }

  handleUpdateStrokes = (id: string, strokes: Stroke[]) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, strokes, updatedAt: new Date().toISOString() } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handleChangeMode = (id: string, mode: EditorMode) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, mode, updatedAt: new Date().toISOString() } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handleUpdateTitle = (id: string, title: string) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, title, updatedAt: new Date().toISOString() } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handleChangeNotebook = (id: string, notebookId: string) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, notebookId, updatedAt: new Date().toISOString() } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handleToggleFavorite = (id: string) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, favorite: !n.favorite } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handleTrashNote = (id: string) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, trashed: true, trashedAt: new Date().toISOString() } : n,
    );
    const wasActive = this.state.activeNoteId === id;
    this.setState(
      { notes, activeNoteId: wasActive ? null : this.state.activeNoteId },
      this.persist,
    );
  }

  handleRestoreNote = (id: string) => {
    const notes = this.state.notes.map(n =>
      n.id === id ? { ...n, trashed: false, trashedAt: undefined } : n,
    );
    this.setState({ notes }, this.persist);
  }

  handlePermanentDelete = (id: string) => {
    const notes = this.state.notes.filter(n => n.id !== id);
    this.setState(
      {
        notes,
        activeNoteId: this.state.activeNoteId === id ? null : this.state.activeNoteId,
      },
      this.persist,
    );
  }

  handleExport = (id: string) => {
    const note = this.state.notes.find(n => n.id === id);
    if (!note) return;
    const safeTitle = (note.title || 'untitled').replace(/[^\w\s.-]+/g, '').trim() || 'untitled';
    const content = `# ${note.title || 'Untitled'}\n\n${note.text || ''}`;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ---------- notebooks ----------
  handleCreateNotebook = () => {
    const name = window.prompt('Notebook name', 'New Notebook');
    if (!name || name.trim().length === 0) return;
    const emoji = window.prompt('Pick a single-character icon (emoji or symbol)', '✦') || '✦';
    const color = NOTEBOOK_COLORS[this.state.notebooks.length % NOTEBOOK_COLORS.length];
    const nb = createNotebook(name.trim(), emoji.slice(0, 2), color);
    this.setState(
      {
        notebooks: [...this.state.notebooks, nb],
        activeView: { notebookId: nb.id },
      },
      this.persist,
    );
  }

  handleRenameNotebook = (id: string, name: string) => {
    const notebooks = this.state.notebooks.map(n =>
      n.id === id ? { ...n, name } : n,
    );
    this.setState({ notebooks }, this.persist);
  }

  handleDeleteNotebook = (id: string) => {
    if (this.state.notebooks.length <= 1) return;
    const remaining = this.state.notebooks.filter(n => n.id !== id);
    const fallbackId = remaining[0].id;
    const notes = this.state.notes.map(n =>
      n.notebookId === id ? { ...n, notebookId: fallbackId } : n,
    );
    const newView: ActiveView =
      typeof this.state.activeView !== 'string' && this.state.activeView.notebookId === id
        ? 'all'
        : this.state.activeView;
    this.setState(
      { notebooks: remaining, notes, activeView: newView },
      this.persist,
    );
  }

  // ---------- misc ----------
  handleQueryChange = (query: string) => {
    this.setState({ query });
  }

  handleSortChange = (sortBy: SortBy) => {
    this.setState({ sortBy }, () => this.persist(false));
  }

  handleToggleTheme = () => {
    const theme: Theme = this.state.theme === 'light' ? 'dark' : 'light';
    this.setState({ theme }, () => this.persist(false));
  }

  handleTogglePreview = () => {
    this.setState({ showPreview: !this.state.showPreview }, () => this.persist(false));
  }

  handleTagClick = (tag: string) => {
    this.setState({ activeTag: tag, activeView: 'all' }, () => this.persist(false));
  }

  handleClearTag = () => {
    this.setState({ activeTag: null });
  }

  render() {
    const {
      notebooks,
      notes,
      activeView,
      activeNoteId,
      query,
      sortBy,
      theme,
      saved,
      showPreview,
      activeTag,
    } = this.state;

    const visibleNotes = sortNotes(
      filterNotesForView(notes, activeView, query, activeTag),
      sortBy,
    );

    const activeNote = activeNoteId
      ? notes.find(n => n.id === activeNoteId) || null
      : null;

    return (
      <div className="App">
        <Sidebar
          notebooks={notebooks}
          notes={notes}
          activeView={activeView}
          onSelectView={this.handleSelectView}
          onCreateNotebook={this.handleCreateNotebook}
          onRenameNotebook={this.handleRenameNotebook}
          onDeleteNotebook={this.handleDeleteNotebook}
          theme={theme}
          onToggleTheme={this.handleToggleTheme}
        />
        <NoteList
          notes={visibleNotes}
          notebooks={notebooks}
          activeView={activeView}
          activeNoteId={activeNoteId}
          onSelectNote={this.handleSelectNote}
          onCreateNote={this.handleCreateNote}
          query={query}
          onQueryChange={this.handleQueryChange}
          sortBy={sortBy}
          onSortChange={this.handleSortChange}
          onToggleFavorite={this.handleToggleFavorite}
          onRestoreNote={this.handleRestoreNote}
          onPermanentDelete={this.handlePermanentDelete}
          searchInputRef={this.searchInputRef}
          activeTag={activeTag}
          onClearTag={this.handleClearTag}
        />
        <Editor
          note={activeNote}
          notebooks={notebooks}
          saved={saved}
          showPreview={showPreview}
          onTogglePreview={this.handleTogglePreview}
          onUpdateTitle={this.handleUpdateTitle}
          onUpdateText={this.handleUpdateText}
          onUpdateStrokes={this.handleUpdateStrokes}
          onChangeMode={this.handleChangeMode}
          onChangeNotebook={this.handleChangeNotebook}
          onToggleFavorite={this.handleToggleFavorite}
          onTrashNote={this.handleTrashNote}
          onRestoreNote={this.handleRestoreNote}
          onPermanentDelete={this.handlePermanentDelete}
          onExport={this.handleExport}
          onTagClick={this.handleTagClick}
          textareaRef={this.textareaRef}
        />
      </div>
    );
  }
}

export default App;
