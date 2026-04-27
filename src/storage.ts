import { AppData, Notebook, Note, ActiveView, Theme, SortBy } from './types';

const STORAGE_KEY = 'notes-app:v2';

export const uid = (): string => {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  );
};

const nowIso = () => new Date().toISOString();

export const NOTEBOOK_COLORS = [
  '#2a6f4d',
  '#1e6091',
  '#9a4f1e',
  '#7d3c98',
  '#b3261e',
  '#1f7a8c',
  '#8b6914',
];

const defaultNotebooks: Notebook[] = [
  {
    id: 'nb-personal',
    name: 'Personal',
    emoji: '✦',
    color: '#2a6f4d',
    createdAt: nowIso(),
  },
  {
    id: 'nb-work',
    name: 'Work',
    emoji: '◆',
    color: '#1e6091',
    createdAt: nowIso(),
  },
  {
    id: 'nb-ideas',
    name: 'Ideas',
    emoji: '◊',
    color: '#9a4f1e',
    createdAt: nowIso(),
  },
];

const sampleNote: Note = {
  id: 'note-welcome',
  notebookId: 'nb-personal',
  title: 'Welcome to Notes',
  strokes: [],
  mode: 'text',
  text: `# Welcome 👋

This is your first note. Notes supports **rich markdown formatting** so you can write *exactly* the way you think.

## Features

- Organize notes into **notebooks** with emojis and colors
- Star ⭐ your favorites
- Tag things with #ideas or #todo
- Live markdown preview (Cmd/Ctrl + E)
- Light & dark mode
- Trash with restore
- Export as markdown

## Markdown reference

You can write \`inline code\`, links like [Replit](https://replit.com), and lists:

1. First item
2. Second item
3. Third item

> Quotes for those special moments.

\`\`\`
// And fenced code blocks
function hello(name) {
  return "Hello, " + name;
}
\`\`\`

Try the toolbar above the editor, or just type plain text — it all works.
`,
  createdAt: nowIso(),
  updatedAt: nowIso(),
  favorite: true,
  trashed: false,
};

const defaultData: AppData = {
  notebooks: defaultNotebooks,
  notes: [sampleNote],
  theme: 'light',
  sortBy: 'updated',
  activeView: 'all',
  activeNoteId: 'note-welcome',
  showPreview: false,
};

export const loadData = (): AppData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultData;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const migratedNotes: Note[] = (parsed.notes || []).map(n => ({
      ...n,
      strokes: Array.isArray((n as Note).strokes) ? (n as Note).strokes : [],
      mode: ((n as Note).mode === 'draw' ? 'draw' : 'text'),
    }));
    return {
      notebooks: parsed.notebooks && parsed.notebooks.length > 0
        ? parsed.notebooks
        : defaultData.notebooks,
      notes: migratedNotes,
      theme: parsed.theme || 'light',
      sortBy: parsed.sortBy || 'updated',
      activeView: parsed.activeView || 'all',
      activeNoteId: parsed.activeNoteId || null,
      showPreview: parsed.showPreview || false,
    };
  } catch {
    return defaultData;
  }
};

export const saveData = (data: AppData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
};

export const createNote = (notebookId: string): Note => ({
  id: 'note-' + uid(),
  notebookId,
  title: 'Untitled',
  text: '',
  strokes: [],
  mode: 'text',
  createdAt: nowIso(),
  updatedAt: nowIso(),
  favorite: false,
  trashed: false,
});

export const createNotebook = (name: string, emoji: string, color: string): Notebook => ({
  id: 'nb-' + uid(),
  name,
  emoji,
  color,
  createdAt: nowIso(),
});

export const extractTags = (text: string): string[] => {
  const re = /(?:^|\s)#([\p{L}\p{N}_-]{2,30})/gu;
  const out: string[] = [];
  const seen = new Set<string>();
  let m;
  while ((m = re.exec(text)) !== null) {
    const tag = m[1].toLowerCase();
    if (!seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
};

export const sortNotes = (notes: Note[], sortBy: SortBy): Note[] => {
  const copy = notes.slice();
  if (sortBy === 'title') {
    copy.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else if (sortBy === 'created') {
    copy.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } else {
    copy.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  // favorites stay near the top within each sort
  copy.sort((a, b) => Number(b.favorite) - Number(a.favorite));
  return copy;
};

export const filterNotesForView = (
  notes: Note[],
  view: ActiveView,
  query: string,
  activeTag: string | null,
): Note[] => {
  let filtered = notes;
  if (view === 'all') {
    filtered = filtered.filter(n => !n.trashed);
  } else if (view === 'favorites') {
    filtered = filtered.filter(n => !n.trashed && n.favorite);
  } else if (view === 'trash') {
    filtered = filtered.filter(n => n.trashed);
  } else {
    const nbId = view.notebookId;
    filtered = filtered.filter(n => !n.trashed && n.notebookId === nbId);
  }

  const q = query.trim().toLowerCase();
  if (q.length > 0) {
    filtered = filtered.filter(
      n =>
        (n.title || '').toLowerCase().indexOf(q) !== -1 ||
        (n.text || '').toLowerCase().indexOf(q) !== -1,
    );
  }

  if (activeTag) {
    const t = activeTag.toLowerCase();
    filtered = filtered.filter(n => extractTags(n.text).indexOf(t) !== -1);
  }

  return filtered;
};
