import * as React from 'react';
import { Stroke, StrokePoint, DrawTool } from '../types';

export type ActiveTool = DrawTool | 'eraser';

interface Props {
  strokes: Stroke[];
  onChangeStrokes: (strokes: Stroke[]) => void;
  tool: ActiveTool;
  color: string;
  width: number;
  active: boolean;
  logicalWidth: number;
}

const ERASER_RADIUS = 14;

class DrawSurface extends React.Component<Props> {
  canvasRef = React.createRef<HTMLCanvasElement>();
  ctx: CanvasRenderingContext2D | null = null;
  drawing = false;
  currentStroke: Stroke | null = null;
  rect: DOMRect | null = null;
  ro: ResizeObserver | null = null;
  parentEl: HTMLElement | null = null;
  displayW = 0;
  displayH = 0;
  dpr = 1;

  componentDidMount() {
    if (this.canvasRef.current) {
      this.ctx = this.canvasRef.current.getContext('2d');
      this.parentEl = this.canvasRef.current.parentElement;
    }
    this.dpr = window.devicePixelRatio || 1;
    if (this.parentEl && typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(this.parentEl);
    }
    this.onResize();
  }

  componentWillUnmount() {
    if (this.ro) this.ro.disconnect();
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.strokes !== this.props.strokes) {
      this.redraw();
    }
  }

  onResize = () => {
    const canvas = this.canvasRef.current;
    const parent = this.parentEl;
    if (!canvas || !parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.displayW = rect.width;
    this.displayH = rect.height;
    canvas.width = Math.max(1, Math.round(this.displayW * this.dpr));
    canvas.height = Math.max(1, Math.round(this.displayH * this.dpr));
    canvas.style.width = this.displayW + 'px';
    canvas.style.height = this.displayH + 'px';
    this.rect = null;
    this.redraw();
  }

  scale(): number {
    return this.displayW > 0 ? this.displayW / this.props.logicalWidth : 1;
  }

  toLogical = (clientX: number, clientY: number): StrokePoint => {
    const canvas = this.canvasRef.current!;
    if (!this.rect) {
      this.rect = canvas.getBoundingClientRect();
    }
    const s = this.scale();
    return {
      x: (clientX - this.rect.left) / s,
      y: (clientY - this.rect.top) / s,
    };
  }

  handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!this.props.active) return;
    e.preventDefault();
    try { (e.target as Element).setPointerCapture(e.pointerId); } catch {}
    this.rect = null;
    const point = this.toLogical(e.clientX, e.clientY);
    if (e.pressure > 0) point.p = e.pressure;

    if (this.props.tool === 'eraser') {
      this.drawing = true;
      this.eraseAt(point);
      return;
    }

    this.drawing = true;
    this.currentStroke = {
      tool: this.props.tool,
      color: this.props.color,
      width: this.props.width,
      points: [point],
    };
    this.redraw();
  }

  handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!this.drawing || !this.props.active) return;
    const point = this.toLogical(e.clientX, e.clientY);
    if (e.pressure > 0) point.p = e.pressure;

    if (this.props.tool === 'eraser') {
      this.eraseAt(point);
      return;
    }

    if (!this.currentStroke) return;
    this.currentStroke.points.push(point);
    this.drawIncrement();
  }

  handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!this.drawing) return;
    try { (e.target as Element).releasePointerCapture(e.pointerId); } catch {}
    this.drawing = false;

    if (this.props.tool !== 'eraser' && this.currentStroke) {
      const stroke = this.currentStroke;
      this.currentStroke = null;
      if (stroke.points.length === 1) {
        stroke.points.push({ x: stroke.points[0].x + 0.1, y: stroke.points[0].y + 0.1 });
      }
      this.props.onChangeStrokes([...this.props.strokes, stroke]);
    }
  }

  eraseAt = (point: StrokePoint) => {
    const r = ERASER_RADIUS;
    const r2 = r * r;
    const remaining = this.props.strokes.filter(stroke => {
      for (const p of stroke.points) {
        const dx = p.x - point.x;
        const dy = p.y - point.y;
        if (dx * dx + dy * dy < r2) return false;
      }
      return true;
    });
    if (remaining.length !== this.props.strokes.length) {
      this.props.onChangeStrokes(remaining);
    }
  }

  applyStrokeStyle = (
    ctx: CanvasRenderingContext2D,
    stroke: Stroke,
    sf: number,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.color;
    if (stroke.tool === 'highlighter') {
      ctx.globalAlpha = 0.32;
      ctx.globalCompositeOperation = 'multiply';
    } else {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.lineWidth = stroke.width * sf;
  }

  drawIncrement = () => {
    if (!this.ctx || !this.currentStroke) return;
    const stroke = this.currentStroke;
    if (stroke.points.length < 2) return;
    const ctx = this.ctx;
    const sf = this.scale() * this.dpr;
    ctx.save();
    this.applyStrokeStyle(ctx, stroke, sf);
    const a = stroke.points[stroke.points.length - 2];
    const b = stroke.points[stroke.points.length - 1];
    ctx.beginPath();
    ctx.moveTo(a.x * sf, a.y * sf);
    ctx.lineTo(b.x * sf, b.y * sf);
    ctx.stroke();
    ctx.restore();
  }

  redraw = () => {
    if (!this.ctx || !this.canvasRef.current) return;
    const ctx = this.ctx;
    const canvas = this.canvasRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sf = this.scale() * this.dpr;
    const all = this.currentStroke
      ? [...this.props.strokes, this.currentStroke]
      : this.props.strokes;
    for (const stroke of all) {
      ctx.save();
      this.applyStrokeStyle(ctx, stroke, sf);
      const pts = stroke.points;
      if (pts.length === 0) { ctx.restore(); continue; }
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.fillStyle = stroke.color;
        ctx.arc(pts[0].x * sf, pts[0].y * sf, (stroke.width * sf) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x * sf, pts[0].y * sf);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * sf, pts[i].y * sf);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  exportPng = (background: string, fileName: string) => {
    if (!this.canvasRef.current) return;
    const src = this.canvasRef.current;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const octx = out.getContext('2d');
    if (!octx) return;
    octx.fillStyle = background;
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(src, 0, 0);
    out.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  render() {
    const { active, tool } = this.props;
    return (
      <canvas
        ref={this.canvasRef}
        className={'draw-canvas-overlay draw-cursor-' + tool}
        style={{ pointerEvents: active ? 'auto' : 'none' }}
        onPointerDown={this.handlePointerDown}
        onPointerMove={this.handlePointerMove}
        onPointerUp={this.handlePointerUp}
        onPointerCancel={this.handlePointerUp}
        onPointerLeave={this.handlePointerUp}
      />
    );
  }
}

export default DrawSurface;
