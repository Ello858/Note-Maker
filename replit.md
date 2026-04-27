# Notes — A Polished Note-Taking App

A modern, three-column note-taking app inspired by GoodNotes / Bear / Apple Notes. Notes are stored locally in the browser.

## Features

- **Type AND draw on the same page**: text and ink share one ruled-paper surface — the Type/Draw toggle just switches which one captures input, drawings stay visible while you type
- **Drawing tools** (GoodNotes-style): pen, highlighter (multiply blend so it tints text underneath), eraser; 3 widths; 8+ colors plus a custom color picker; undo/redo; clear page; export drawing as PNG; pressure-sensitive when used with a stylus
- **Ruled paper page** that auto-grows with your text and works with mouse, touch, and stylus via Pointer Events
- **Notebooks**: Organize notes into colored notebooks with emoji icons
- **Favorites & Trash**: Star important notes, soft-delete with restore
- **Markdown editor** with live preview (split view) — Cmd/Ctrl + E to toggle
- **Format toolbar**: Headings, bold/italic/strike/code, lists, checklists, quotes, links
- **Smart Enter**: Continues lists, exits empty bullets, increments numbered lists
- **Auto title**: First line becomes the note title until you customize it
- **Tags**: Type `#tag` anywhere to attach a tag; click to filter
- **Search**: Filter by title or content (Cmd/Ctrl + F)
- **Sort**: Recently edited, newest first, title A–Z
- **Light & dark mode** with persistent preference
- **Export** any note as a `.md` file (or the drawing as a `.png`)
- **Word count, character count, reading time** (or stroke count in draw mode)
- **Auto-save** every 250ms with a "Saved" pill
- **Keyboard shortcuts**: ⌘N new note · ⌘F focus search · ⌘E preview · ⌘B bold · ⌘I italic · ⇥ indent

## Tech Stack

- **React 16** + TypeScript
- **Vite 5** dev server / bundler
- **marked** for markdown rendering
- **localStorage** for persistence (no backend)

## Project Layout

```
index.html              Vite entry HTML
src/
  index.tsx             ReactDOM render
  index.css             Global resets
  App.tsx               Root component, all state + persistence + shortcuts
  App.css               Full design system (light + dark themes)
  types.ts              TypeScript interfaces
  storage.ts            localStorage load/save, sort/filter, default seed
  markdown.ts           marked wrapper + textarea editing helpers
  components/
    Sidebar.tsx         Notebooks + library filters + theme toggle
    NoteList.tsx        Search, sort, note cards
    Editor.tsx          Title, format/draw toolbar, page (textarea + canvas overlay), preview, footer
    DrawSurface.tsx     Canvas overlay sized to its parent via ResizeObserver; logical coords (LOGICAL_WIDTH=800) so strokes scale with the page; pen/highlighter/eraser
    DrawToolbar.tsx     Tool / color / width / undo / redo / clear / export PNG controls (pure controlled component)
public/
  favicon.ico
  manifest.json
```

## Development

```
npm run dev    # Vite dev server on 0.0.0.0:5000
npm run build  # Production build to dist/
```

The dev server allows all hosts so it works behind the Replit proxy iframe.

## Deployment

Configured as a static deployment:
- Build: `npm run build`
- Public dir: `dist`
