export type Box = { x: number; y: number; w: number; h: number };
export type Vec = { x: number; y: number };

export type LayoutItem = {
  index: number;
  angle: number;
  button: Vec;
  label: Box | null;
};

export type RadialLayout = {
  presentation: "orbit" | "list";
  radius: number;
  button: number;
  items: LayoutItem[];
  problems: string[];
};

const GAP = 8;
const FONT = 13;
const LINE = 18;
const PAD_X = 12;
const PAD_Y = 6;

function charW(ch: string): number {
  if (ch === " " || ch === "\u00a0") return 4;
  if (/[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) return 14;
  if (/[A-Z]/.test(ch)) return 9.2;
  if (/[0-9]/.test(ch)) return 8.2;
  return 7.6;
}

export function measureLabel(text: string): { w: number; h: number } {
  const maxInner = 156;
  const lines: string[] = [];
  let line = "";
  let width = 0;
  for (const ch of Array.from(text)) {
    const cw = charW(ch);
    if (line && width + cw > maxInner) {
      lines.push(line);
      line = ch === " " ? "" : ch;
      width = line ? charW(line) : 0;
    } else {
      line += ch;
      width += cw;
    }
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 2);
  const inner = Math.max(1, ...shown.map((row) => Array.from(row).reduce((sum, ch) => sum + charW(ch), 0)));
  return {
    w: Math.ceil(inner + PAD_X * 2 + 10),
    h: shown.length * LINE + PAD_Y * 2,
  };
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function inside(b: Box, safe: Box): boolean {
  return b.x >= safe.x - 0.5 && b.y >= safe.y - 0.5 && b.x + b.w <= safe.x + safe.w + 0.5 && b.y + b.h <= safe.y + safe.h + 0.5;
}

function circleHits(x: number, y: number, r: number, b: Box): boolean {
  const nx = Math.max(b.x, Math.min(x, b.x + b.w));
  const ny = Math.max(b.y, Math.min(y, b.y + b.h));
  const dx = x - nx;
  const dy = y - ny;
  return dx * dx + dy * dy < r * r;
}

function circleInside(x: number, y: number, r: number, safe: Box): boolean {
  return x - r >= safe.x && y - r >= safe.y && x + r <= safe.x + safe.w && y + r <= safe.y + safe.h;
}

function clampBox(b: Box, safe: Box): Box {
  const x = Math.min(Math.max(b.x, safe.x), safe.x + safe.w - b.w);
  const y = Math.min(Math.max(b.y, safe.y), safe.y + safe.h - b.h);
  return { ...b, x, y };
}

function angDiff(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

function freeGroups(cx: number, cy: number, radius: number, br: number, safe: Box, obstacles: Box[]): number[][] {
  const samples = 96;
  const step = (Math.PI * 2) / samples;
  const angles: number[] = [];
  for (let i = 0; i < samples; i++) {
    const a = -Math.PI + (i + 0.5) * step;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (!circleInside(x, y, br, safe)) continue;
    if (obstacles.some((o) => circleHits(x, y, br + GAP, o))) continue;
    angles.push(a);
  }
  if (!angles.length) return [];
  const groups: number[][] = [[angles[0]]];
  for (let i = 1; i < angles.length; i++) {
    if (angles[i] - angles[i - 1] <= step * 1.8) groups[groups.length - 1].push(angles[i]);
    else groups.push([angles[i]]);
  }
  if (groups.length > 1) {
    const first = groups[0];
    const last = groups[groups.length - 1];
    const wrap = first[0] + Math.PI * 2 - last[last.length - 1];
    if (wrap <= step * 1.8) {
      groups[0] = last.concat(first);
      groups.pop();
    }
  }
  return groups;
}

function placeButtons(
  center: Vec,
  count: number,
  radius: number,
  br: number,
  safe: Box,
  obstacles: Box[],
): { button: Vec; angle: number }[] | null {
  const groups = freeGroups(center.x, center.y, radius, br, safe, obstacles);
  if (!groups.length) return null;
  const aim = Math.atan2(safe.y + safe.h * 0.38 - center.y, safe.x + safe.w * 0.32 - center.x);
  let best: number[] | null = null;
  let bestScore = -Infinity;
  for (const group of groups) {
    if (group.length < count) continue;
    const mid = group[Math.floor(group.length / 2)];
    const span = group.length;
    const score = span - angDiff(mid, aim) * 4;
    if (score > bestScore) {
      bestScore = score;
      best = group;
    }
  }
  if (!best) return null;
  const pts: { button: Vec; angle: number }[] = [];
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const u = 0.1 + t * 0.8;
    const idx = Math.round(u * (best.length - 1));
    if (used.has(idx)) return null;
    used.add(idx);
    const angle = best[idx];
    pts.push({
      angle,
      button: {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      },
    });
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i].button.x - pts[j].button.x;
      const dy = pts[i].button.y - pts[j].button.y;
      if (dx * dx + dy * dy < (br * 2 + 10) * (br * 2 + 10)) return null;
    }
  }
  return pts;
}

function separated(a: Box, b: Box, gap: number): boolean {
  return a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y;
}

function clearOf(box: Box, safe: Box, blockers: Box[], gap = GAP): boolean {
  if (!inside(box, safe)) return false;
  return blockers.every((blocker) => separated(box, blocker, gap));
}

function halfAlong(w: number, h: number, dir: Vec): number {
  return Math.abs(dir.x) * (w / 2) + Math.abs(dir.y) * (h / 2);
}

function placeOneLabel(
  button: Vec,
  origin: Vec,
  size: { w: number; h: number },
  br: number,
  safe: Box,
  blockers: Box[],
): Box | null {
  const dx = button.x - origin.x;
  const dy = button.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  const dir = { x: dx / len, y: dy / len };
  const tang = { x: -dir.y, y: dir.x };
  const axes = [dir, { x: -dir.x, y: -dir.y }, tang, { x: -tang.x, y: -tang.y }];
  const candidates: Box[] = [];
  for (const axis of axes) {
    const reach = br + GAP + halfAlong(size.w, size.h, axis) + 1;
    for (let extra = 0; extra <= 72; extra += 12) {
      const dist = reach + extra;
      const cx = button.x + axis.x * dist;
      const cy = button.y + axis.y * dist;
      candidates.push({ x: cx - size.w / 2, y: cy - size.h / 2, w: size.w, h: size.h });
    }
  }
  for (const raw of candidates) {
    if (raw.w > safe.w || raw.h > safe.h) continue;
    const box = clampBox(raw, safe);
    if (Math.hypot(box.x - raw.x, box.y - raw.y) > 72) continue;
    if (clearOf(box, safe, blockers)) return box;
  }
  return null;
}

function tryOrbit(
  center: Vec,
  pts: { button: Vec; angle: number }[],
  sizes: ({ w: number; h: number } | null)[],
  br: number,
  safe: Box,
  obstacles: Box[],
): (Box | null)[] | null {
  const buttonBoxes = pts.map((p) => ({
    x: p.button.x - br,
    y: p.button.y - br,
    w: br * 2,
    h: br * 2,
  }));
  const labels: (Box | null)[] = sizes.map(() => null);
  const order = pts
    .map((_, i) => i)
    .filter((i) => sizes[i])
    .sort((a, b) => {
      const room = (i: number) => {
        const p = pts[i].button;
        return Math.min(p.x - safe.x, safe.x + safe.w - p.x, p.y - safe.y, safe.y + safe.h - p.y);
      };
      return room(a) - room(b);
    });
  const placed: Box[] = [];
  for (const i of order) {
    const size = sizes[i];
    if (!size) continue;
    const blockers = [...obstacles, ...buttonBoxes, ...placed];
    const box = placeOneLabel(pts[i].button, center, size, br, safe, blockers);
    if (!box) return null;
    labels[i] = box;
    placed.push(box);
  }
  return labels;
}

function inflate(b: Box, gap: number): Box {
  return { x: b.x - gap, y: b.y - gap, w: b.w + gap * 2, h: b.h + gap * 2 };
}

function tryList(
  pts: { button: Vec }[],
  sizes: { w: number; h: number }[],
  br: number,
  safe: Box,
  obstacles: Box[],
): Box[] | null {
  if (!sizes.length) return [];
  const rowW = Math.max(...sizes.map((s) => s.w));
  const rowH = Math.max(...sizes.map((s) => s.h));
  const gap = 6;
  const totalH = sizes.length * rowH + (sizes.length - 1) * gap;
  const buttons = pts.map((p) => inflate({ x: p.button.x - br, y: p.button.y - br, w: br * 2, h: br * 2 }, GAP));
  const blocked = [...obstacles.map((b) => inflate(b, GAP)), ...buttons];
  const centroid = pts.reduce(
    (acc, p) => ({ x: acc.x + p.button.x / pts.length, y: acc.y + p.button.y / pts.length }),
    { x: 0, y: 0 },
  );
  let best: Box[] | null = null;
  let bestScore = Infinity;
  const step = 12;
  for (let y = safe.y; y + totalH <= safe.y + safe.h; y += step) {
    for (let x = safe.x; x + rowW <= safe.x + safe.w; x += step) {
      const boxes = sizes.map((size, i) => ({
        x,
        y: y + i * (rowH + gap),
        w: rowW,
        h: size.h,
      }));
      if (boxes.some((b) => !inside(b, safe) || blocked.some((o) => overlap(b, o)))) continue;
      if (boxes.some((a, i) => boxes.some((b, j) => i !== j && overlap(inflate(a, 4), b)))) continue;
      const score = Math.hypot(x + rowW / 2 - centroid.x, y + totalH / 2 - centroid.y);
      if (score < bestScore) {
        bestScore = score;
        best = boxes;
      }
    }
  }
  return best;
}

function tryStagger(
  pts: { button: Vec }[],
  sizes: ({ w: number; h: number } | null)[],
  br: number,
  safe: Box,
  obstacles: Box[],
): (Box | null)[] | null {
  const buttonBoxes = pts.map((point) => ({
    x: point.button.x - br,
    y: point.button.y - br,
    w: br * 2,
    h: br * 2,
  }));
  const above = Math.min(...pts.map((point) => point.button.y - safe.y));
  const below = Math.min(...pts.map((point) => safe.y + safe.h - point.button.y));
  const sign = above >= below ? -1 : 1;
  const labels: (Box | null)[] = sizes.map(() => null);
  const placed: Box[] = [];
  for (let i = 0; i < pts.length; i++) {
    const size = sizes[i];
    if (!size) continue;
    const stagger = (i % 2) * (size.h + GAP);
    const raw = {
      x: pts[i].button.x - size.w / 2,
      y: sign < 0 ? pts[i].button.y - br - GAP - size.h - stagger : pts[i].button.y + br + GAP + stagger,
      w: size.w,
      h: size.h,
    };
    if (raw.w > safe.w || raw.h > safe.h) return null;
    const box = clampBox(raw, safe);
    if (Math.hypot(box.x - raw.x, box.y - raw.y) > 36) return null;
    if (!clearOf(box, safe, [...obstacles, ...buttonBoxes, ...placed])) return null;
    labels[i] = box;
    placed.push(box);
  }
  return labels;
}

function tryRow(count: number, br: number, safe: Box, obstacles: Box[], anchor: Vec) {
  const pitch = br * 2 + 10;
  const width = pitch * (count - 1) + br * 2;
  const height = br * 2;
  let best: { button: Vec; angle: number }[] | null = null;
  let bestScore = Infinity;
  for (let y = safe.y; y + height <= safe.y + safe.h; y += 8) {
    for (let x = safe.x; x + width <= safe.x + safe.w; x += 8) {
      const pts: { button: Vec; angle: number }[] = [];
      let ok = true;
      for (let i = 0; i < count; i++) {
        const button = { x: x + br + i * pitch, y: y + br };
        const box = { x: button.x - br, y: button.y - br, w: br * 2, h: br * 2 };
        if (!inside(box, safe) || obstacles.some((obstacle) => overlap(inflate(box, GAP), obstacle))) {
          ok = false;
          break;
        }
        pts.push({ button, angle: Math.atan2(button.y - anchor.y, button.x - anchor.x) });
      }
      if (!ok) continue;
      const score =
        Math.hypot(x + width / 2 - anchor.x, y + height / 2 - anchor.y) + Math.abs(y + height / 2 - anchor.y);
      if (score < bestScore) {
        bestScore = score;
        best = pts;
      }
    }
  }
  return best;
}

function tryCluster(count: number, br: number, safe: Box, obstacles: Box[], anchor: Vec) {
  const cols = Math.min(2, count);
  const rows = Math.ceil(count / cols);
  const cell = br * 2 + GAP;
  const gridW = cols * cell;
  const gridH = rows * cell;
  let best: { button: Vec; angle: number }[] | null = null;
  let bestD = Infinity;
  for (let y = safe.y; y + gridH <= safe.y + safe.h; y += 8) {
    for (let x = safe.x; x + gridW <= safe.x + safe.w; x += 8) {
      const pts: { button: Vec; angle: number }[] = [];
      let ok = true;
      for (let i = 0; i < count; i++) {
        const button = {
          x: x + (i % cols) * cell + cell / 2,
          y: y + Math.floor(i / cols) * cell + cell / 2,
        };
        const box = { x: button.x - br, y: button.y - br, w: br * 2, h: br * 2 };
        if (!inside(box, safe) || obstacles.some((obstacle) => overlap(inflate(box, GAP), obstacle))) {
          ok = false;
          break;
        }
        pts.push({ button, angle: Math.atan2(button.y - anchor.y, button.x - anchor.x) });
      }
      if (!ok) continue;
      const distance = Math.hypot(x + gridW / 2 - anchor.x, y + gridH / 2 - anchor.y);
      if (distance < bestD) {
        bestD = distance;
        best = pts;
      }
    }
  }
  return best;
}

function finishLayout(
  center: Vec,
  pts: { button: Vec; angle: number }[],
  sizes: ({ w: number; h: number } | null)[],
  br: number,
  diameter: number,
  radius: number,
  safe: Box,
  obstacles: Box[],
): RadialLayout | null {
  const orbit = tryOrbit(center, pts, sizes, br, safe, obstacles);
  if (orbit) {
    return {
      presentation: "orbit",
      radius,
      button: diameter,
      problems: [],
      items: pts.map((point, index) => ({ index, angle: point.angle, button: point.button, label: orbit[index] })),
    };
  }
  const stagger = tryStagger(pts, sizes, br, safe, obstacles);
  if (stagger) {
    return {
      presentation: "orbit",
      radius,
      button: diameter,
      problems: [],
      items: pts.map((point, index) => ({ index, angle: point.angle, button: point.button, label: stagger[index] })),
    };
  }
  const required = sizes.filter((size): size is { w: number; h: number } => Boolean(size));
  const list = tryList(pts, required, br, safe, obstacles);
  if (!list) return null;
  let cursor = 0;
  return {
    presentation: "list",
    radius,
    button: diameter,
    problems: [],
    items: pts.map((point, index) => ({
      index,
      angle: point.angle,
      button: point.button,
      label: sizes[index] ? list[cursor++] : null,
    })),
  };
}
export function layoutRadial(opts: {
  center: Vec;
  labels: (string | null)[];
  radius: number;
  button: number;
  viewport: { w: number; h: number };
  obstacles: Box[];
  inset?: number;
}): RadialLayout {
  const inset = opts.inset ?? 16;
  const safe: Box = {
    x: inset,
    y: inset,
    w: Math.max(0, opts.viewport.w - inset * 2),
    h: Math.max(0, opts.viewport.h - inset * 2),
  };
  const sizes = opts.labels.map((text) => (text ? measureLabel(text) : null));
  const count = opts.labels.length;
  const diameters = opts.button === 48 ? [48] : [opts.button, 48];

  for (const diameter of diameters) {
    const br = diameter / 2;
    const arc = (() => {
      for (let radius = opts.radius; radius >= br + 52; radius -= 4) {
        const placed = placeButtons(opts.center, count, radius, br, safe, opts.obstacles);
        if (placed) return { pts: placed, radius };
      }
      return null;
    })();
    if (arc) {
      const laid = finishLayout(opts.center, arc.pts, sizes, br, diameter, arc.radius, safe, opts.obstacles);
      if (laid) return laid;
    }
    const row = tryRow(count, br, safe, opts.obstacles, opts.center);
    if (row) {
      const reach = Math.round(Math.hypot(row[0].button.x - opts.center.x, row[0].button.y - opts.center.y));
      const laid = finishLayout(opts.center, row, sizes, br, diameter, reach, safe, opts.obstacles);
      if (laid) return laid;
    }
    const clustered = tryCluster(count, br, safe, opts.obstacles, opts.center);
    if (clustered) {
      const reach = Math.round(Math.hypot(clustered[0].button.x - opts.center.x, clustered[0].button.y - opts.center.y));
      const laid = finishLayout(opts.center, clustered, sizes, br, diameter, reach, safe, opts.obstacles);
      if (laid) return laid;
    }
  }

  return {
    presentation: "list",
    radius: opts.radius,
    button: opts.button,
    problems: ["no-room-for-buttons"],
    items: opts.labels.map((_, index) => ({
      index,
      angle: 0,
      button: opts.center,
      label: null,
    })),
  };
}

export function pickItem(x: number, y: number, center: Vec, items: { angle: number; button: Vec }[]): number | null {
  for (let i = 0; i < items.length; i++) {
    if (Math.hypot(x - items[i].button.x, y - items[i].button.y) <= 36) return i;
  }
  if (Math.hypot(x - center.x, y - center.y) < 36) return null;
  const a = Math.atan2(y - center.y, x - center.x);
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < items.length; i++) {
    const d = angDiff(a, items[i].angle);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0) return null;
  let gap = Math.PI;
  for (let i = 0; i < items.length; i++) {
    if (i === best) continue;
    gap = Math.min(gap, angDiff(items[best].angle, items[i].angle));
  }
  if (bestD > Math.max(0.45, gap * 0.55)) return null;
  return best;
}

export function auditLayout(layout: RadialLayout, viewport: { w: number; h: number }, obstacles: Box[], button: number): string[] {
  const problems = [...layout.problems];
  const inset = 16;
  const safe: Box = { x: inset, y: inset, w: viewport.w - inset * 2, h: viewport.h - inset * 2 };
  const boxes: Box[] = [];
  const br = button / 2;
  for (const item of layout.items) {
    const buttonBox = { x: item.button.x - br, y: item.button.y - br, w: button, h: button };
    if (!inside(buttonBox, safe)) problems.push(`button-${item.index}-offscreen`);
    if (obstacles.some((o) => overlap(buttonBox, o))) problems.push(`button-${item.index}-hits-obstacle`);
    if (item.label) {
      if (!inside(item.label, safe)) problems.push(`label-${item.index}-offscreen`);
      if (obstacles.some((o) => overlap(item.label!, o))) problems.push(`label-${item.index}-hits-obstacle`);
      if (overlap(item.label, buttonBox)) problems.push(`label-${item.index}-hits-button`);
      for (const other of boxes) {
        if (overlap(item.label, other)) problems.push(`label-${item.index}-overlap`);
      }
      boxes.push(item.label);
    }
  }
  return problems;
}
