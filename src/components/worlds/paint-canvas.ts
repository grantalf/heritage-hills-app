/**
 * Paints a scene on a browser canvas. The phone version is stage.tsx; both read
 * the same list (lib/worlds/scene.ts).
 */
import type { SheetMeta } from '@/lib/worlds/atlas.generated';
import { isBox, type Scene } from '@/lib/worlds/scene';

/** `scale` is how many canvas dots one game unit takes. */
export function paintScene(c: CanvasRenderingContext2D, scene: Scene, atlas: Record<string, SheetMeta>, pictures: Record<string, CanvasImageSource & { width: number; height: number }>, scale: number): void {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = scene.back;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  for (const layer of scene.layers) {
    // Whole dots only, so pieces that touch never show a thin line between them.
    const ox = Math.round(layer.x * scale);
    const oy = Math.round(layer.y * scale);
    if (layer.clip) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.save();
      c.beginPath();
      c.rect(0, layer.clip[0] * scale, c.canvas.width, (layer.clip[1] - layer.clip[0]) * scale);
      c.clip();
    }
    for (const i of layer.items) {
      if (!i.a) continue;
      c.globalAlpha = i.a;
      if (isBox(i)) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = i.c;
        c.fillRect(Math.round(ox + i.x * scale), Math.round(oy + i.y * scale), Math.ceil(i.w * scale), Math.ceil(i.h * scale));
        continue;
      }
      const m = atlas[i.s];
      const picture = pictures[i.s];
      if (!m || !picture) continue;
      const fw = picture.width / m.cols;
      const fh = picture.height / m.rows;
      const px = (m.pad * fw) / (m.w + m.pad * 2);
      const py = (m.pad * fh) / (m.h + m.pad * 2);
      const cos = Math.cos(i.r) * scale;
      const sin = Math.sin(i.r) * scale;
      const x = ox + i.x * scale;
      const y = oy + i.y * scale;
      const still = !i.r;
      c.setTransform(cos * i.sx, sin * i.sx, -sin * i.sy, cos * i.sy, still ? Math.round(x) : x, still ? Math.round(y) : y);
      c.drawImage(picture, (i.f % m.cols) * fw + px, Math.floor(i.f / m.cols) * fh + py, fw - px * 2, fh - py * 2, -m.ax, -m.ay, m.w, m.h);
    }
    if (layer.clip) c.restore();
  }
}
