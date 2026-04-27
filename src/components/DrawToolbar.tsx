import * as React from 'react';
import { ActiveTool } from './DrawSurface';

interface Props {
  tool: ActiveTool;
  color: string;
  width: number;
  onSelectTool: (t: ActiveTool) => void;
  onSelectColor: (c: string) => void;
  onSelectWidth: (w: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onExportPng: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const PEN_COLORS = [
  '#1a1a1a',
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#a855f7',
  '#ea580c',
  '#0891b2',
  '#ffffff',
];

export const HIGHLIGHTER_COLORS = [
  '#fde047',
  '#86efac',
  '#fda4af',
  '#93c5fd',
  '#c4b5fd',
  '#fdba74',
];

export const PEN_WIDTHS = [1.5, 3, 5];
export const HIGHLIGHTER_WIDTHS = [12, 20, 32];

const DrawToolbar: React.SFC<Props> = (props) => {
  const {
    tool, color, width,
    onSelectTool, onSelectColor, onSelectWidth,
    onUndo, onRedo, onClear, onExportPng,
    canUndo, canRedo,
  } = props;

  const colors = tool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS;
  const widths = tool === 'highlighter' ? HIGHLIGHTER_WIDTHS : PEN_WIDTHS;
  const isCustom = tool !== 'eraser'
    && PEN_COLORS.indexOf(color) === -1
    && HIGHLIGHTER_COLORS.indexOf(color) === -1;

  return (
    <div className="draw-toolbar">
      <div className="draw-tool-group">
        <button
          type="button"
          className={'draw-tool' + (tool === 'pen' ? ' is-active' : '')}
          onClick={() => onSelectTool('pen')}
          title="Pen"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
            <line x1="2" y1="2" x2="7.586" y2="7.586" />
            <circle cx="11" cy="11" r="2" />
          </svg>
        </button>
        <button
          type="button"
          className={'draw-tool' + (tool === 'highlighter' ? ' is-active' : '')}
          onClick={() => onSelectTool('highlighter')}
          title="Highlighter"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 11l-6 6v3h3l6-6" />
            <path d="M22 12l-4.6 4.6a2 2 0 0 1-2.83 0l-5.17-5.17a2 2 0 0 1 0-2.83L14 4" />
          </svg>
        </button>
        <button
          type="button"
          className={'draw-tool' + (tool === 'eraser' ? ' is-active' : '')}
          onClick={() => onSelectTool('eraser')}
          title="Eraser"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 20H7l-4-4a2 2 0 0 1 0-2.83l9.17-9.17a2 2 0 0 1 2.83 0l5.66 5.66a2 2 0 0 1 0 2.83L13 20" />
            <line x1="18" y1="13" x2="9" y2="4" />
          </svg>
        </button>
      </div>

      <span className="draw-sep" />

      <div className="draw-widths">
        {widths.map(w => (
          <button
            key={w}
            type="button"
            className={'draw-width' + (width === w ? ' is-active' : '')}
            onClick={() => onSelectWidth(w)}
            disabled={tool === 'eraser'}
            title={`Width ${w}px`}
          >
            <span
              className="draw-width-dot"
              style={{
                width: Math.min(w * 1.4, 28),
                height: Math.min(w * 1.4, 28),
                background: tool === 'eraser' ? 'var(--text-muted)' : color,
                opacity: tool === 'highlighter' ? 0.5 : 1,
              }}
            />
          </button>
        ))}
      </div>

      <span className="draw-sep" />

      <div className="draw-colors">
        {colors.map(c => (
          <button
            key={c}
            type="button"
            className={'draw-color' + (color === c ? ' is-active' : '')}
            onClick={() => onSelectColor(c)}
            disabled={tool === 'eraser'}
            title={c}
            style={{ background: c }}
          />
        ))}
        <label
          className={'draw-color draw-color-custom' + (isCustom ? ' is-active' : '')}
          title="Custom color"
          style={{ background: isCustom ? color : undefined }}
        >
          <input
            type="color"
            value={color}
            disabled={tool === 'eraser'}
            onChange={e => onSelectColor(e.target.value)}
          />
        </label>
      </div>

      <span className="draw-sep" />

      <div className="draw-actions">
        <button
          type="button"
          className="draw-action"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo last stroke"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7v6h6" />
            <path d="M21 17a9 9 0 0 0-15-6.7L3 13" />
          </svg>
        </button>
        <button
          type="button"
          className="draw-action"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 7v6h-6" />
            <path d="M3 17a9 9 0 0 1 15-6.7L21 13" />
          </svg>
        </button>
        <button
          type="button"
          className="draw-action"
          onClick={onExportPng}
          title="Export drawing as PNG"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </button>
        <button
          type="button"
          className="draw-action draw-clear"
          onClick={onClear}
          disabled={!canUndo}
          title="Clear drawing"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default DrawToolbar;
