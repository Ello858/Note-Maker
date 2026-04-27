export interface Notebook {
  id: string;
  name: string;
  emoji: string;
  color: string;
  createdAt: string;
}

export interface StrokePoint {
  x: number;
  y: number;
  p?: number;
}

export type DrawTool = 'pen' | 'highlighter';

export interface Stroke {
  tool: DrawTool;
  color: string;
  width: number;
  points: StrokePoint[];
}

export type EditorMode = 'text' | 'draw';

export interface Note {
  id: string;
  notebookId: string;
  title: string;
  text: string;
  strokes: Stroke[];
  mode: EditorMode;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
  trashed: boolean;
  trashedAt?: string;
}

export type SpecialView = 'all' | 'favorites' | 'trash';
export type ActiveView = SpecialView | { notebookId: string };
export type SortBy = 'updated' | 'created' | 'title';
export type Theme = 'light' | 'dark';

export interface AppData {
  notebooks: Notebook[];
  notes: Note[];
  theme: Theme;
  sortBy: SortBy;
  activeView: ActiveView;
  activeNoteId: string | null;
  showPreview: boolean;
}
