/**
 * ตัวช่วยสร้างไฟล์ draw.io (.drawio) + ภาพตัวอย่าง SVG จากข้อมูลชุดเดียวกัน
 *
 * page   = { name, width, height, cells: [] }
 * vertex = { id, kind, x, y, w, h, text, style: {...} }
 * edge   = { id, edge: true, source, target, exit:[rx,ry], entry:[rx,ry], points:[[x,y]], label, labelAt, ... }
 *
 * ข้อความ: "\n" = ขึ้นบรรทัดใหม่, **ตัวหนา**
 */

// ───────────────────────── สีและรูปแบบ ─────────────────────────
export const C = {
  start: { fill: '#d5e8d4', stroke: '#82b366' },
  process: { fill: '#dae8fc', stroke: '#6c8ebf' },
  decision: { fill: '#fff2cc', stroke: '#d6b656' },
  io: { fill: '#f5f5f5', stroke: '#666666' },
  db: { fill: '#e1d5e7', stroke: '#9673a6' },
  doc: { fill: '#ffe6cc', stroke: '#d79b00' },
  error: { fill: '#f8cecc', stroke: '#b85450' },
  note: { fill: '#fffbe6', stroke: '#c9b458' },
  white: { fill: '#ffffff', stroke: '#666666' },
};

const FONT = 'Sarabun, Thonburi, Tahoma, sans-serif';

// ───────────────────────── สร้าง cell ─────────────────────────
let autoId = 0;
const nextId = (p) => `${p}${++autoId}`;

export function node(kind, x, y, w, h, text = '', style = {}) {
  return { id: style.id || nextId('n'), kind, x, y, w, h, text, style };
}

export function edge(source, target, opts = {}) {
  return { id: opts.id || nextId('e'), edge: true, source: source.id, target: target.id, ...opts };
}

// ───────────────────────── escape ─────────────────────────
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** ข้อความ → HTML ของ draw.io (escape ก่อน แล้วค่อยแปลง ** และ \n) */
const toHtml = (text) => escHtml(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

// ───────────────────────── style ของ draw.io ─────────────────────────
function baseStyle(kind) {
  switch (kind) {
    case 'start':
      return 'rounded=1;arcSize=50;';
    case 'process':
      return 'rounded=0;';
    case 'decision':
      return 'rhombus;';
    case 'io':
      return 'shape=parallelogram;perimeter=parallelogramPerimeter;fixedSize=1;size=16;';
    case 'db':
      return 'shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=8;';
    case 'doc':
      return 'shape=document;boundedLbl=1;size=0.2;';
    case 'ellipse':
      return 'ellipse;';
    case 'actor':
      return 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;outlineConnect=0;';
    case 'boundary':
      return 'rounded=0;verticalAlign=top;fontStyle=1;spacingTop=8;';
    case 'table':
      return 'swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=28;horizontalStack=0;resizeParent=1;resizeParentMax=0;collapsible=0;marginBottom=0;';
    case 'row':
      return 'text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;spacingLeft=6;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;';
    case 'line':
      return 'line;strokeWidth=1;fillColor=none;align=left;verticalAlign=middle;spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;points=[];portConstraint=eastwest;';
    case 'text':
      return 'text;strokeColor=none;fillColor=none;verticalAlign=middle;';
    default:
      return 'rounded=0;';
  }
}

function vertexStyle(v) {
  const s = v.style;
  let st = baseStyle(v.kind) + 'whiteSpace=wrap;html=1;';
  if (s.fill !== undefined) st += `fillColor=${s.fill};`;
  if (s.stroke !== undefined) st += `strokeColor=${s.stroke};`;
  if (s.fontColor) st += `fontColor=${s.fontColor};`;
  if (s.fontSize) st += `fontSize=${s.fontSize};`;
  if (s.bold) st += 'fontStyle=1;';
  if (s.align) st += `align=${s.align};spacingLeft=6;`;
  if (s.valign) st += `verticalAlign=${s.valign};`;
  if (s.dashed) st += 'dashed=1;';
  if (s.radius) st += `rounded=1;arcSize=${s.radius};absoluteArcSize=1;`;
  if (s.strokeWidth) st += `strokeWidth=${s.strokeWidth};`;
  st += `fontFamily=${FONT.split(',')[0]};`;
  return st;
}

const ARROW = {
  block: 'block;endFill=1',
  open: 'open;endFill=0',
  hollow: 'block;endFill=0',
  none: 'none',
  diamond: 'diamondThin;endFill=1',
  ERmany: 'ERmany;endFill=0',
  ERone: 'ERmandOne;endFill=0',
};
function arrowStyle(which, arrow) {
  const [shape, fill] = (ARROW[arrow] || ARROW.block).split(';');
  return `${which}Arrow=${shape};${fill ? (which === 'end' ? fill : fill.replace('end', 'start')) + ';' : ''}`;
}

function edgeStyle(e) {
  let st = e.straight ? 'rounded=0;html=1;' : 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;';
  st += arrowStyle('end', e.endArrow || 'block');
  st += arrowStyle('start', e.startArrow || 'none');
  if (e.exit) st += `exitX=${e.exit[0]};exitY=${e.exit[1]};exitDx=0;exitDy=0;`;
  if (e.entry) st += `entryX=${e.entry[0]};entryY=${e.entry[1]};entryDx=0;entryDy=0;`;
  if (e.dashed) st += 'dashed=1;';
  st += `fontFamily=${FONT.split(',')[0]};fontSize=12;`;
  if (e.label) st += 'labelBackgroundColor=#ffffff;';
  return st;
}

// ───────────────────────── XML ของ draw.io ─────────────────────────
/** ตำแหน่งป้ายที่ปลายเส้น: ด้านล่าง → ใต้จุด, ด้านบน → เหนือจุด, ด้านข้าง → เหนือเส้นฝั่งนอกกล่อง */
function labelPlacement(port = [0.5, 0.5]) {
  const [rx, ry] = port;
  if (ry === 1) return { align: 'left', valign: 'top', dx: 6, dy: 4 };
  if (ry === 0) return { align: 'left', valign: 'bottom', dx: 6, dy: -4 };
  if (rx === 0) return { align: 'right', valign: 'bottom', dx: -6, dy: -4 };
  return { align: 'left', valign: 'bottom', dx: 6, dy: -4 };
}

function cellXml(c) {
  if (c.edge) {
    const pts = (c.points || []).map(([x, y]) => `<mxPoint x="${x}" y="${y}"/>`).join('');
    const labelGeom = c.labelAt ? ` x="${c.labelAt}"` : '';
    let xml = `<mxCell id="${c.id}" value="${escAttr(toHtml(c.label || ''))}" style="${edgeStyle(c)}" edge="1" parent="${c.parent || '1'}" source="${c.source}" target="${c.target}">`;
    xml += `<mxGeometry${labelGeom} relative="1" as="geometry">${pts ? `<Array as="points">${pts}</Array>` : ''}</mxGeometry></mxCell>`;
    // ป้าย multiplicity ที่ปลายเส้น (UML) — วางนอกกล่องตามด้านที่เส้นออก/เข้า
    for (const [key, x, port] of [['startLabel', -1, c.exit], ['endLabel', 1, c.entry]]) {
      if (!c[key]) continue;
      const p = labelPlacement(port);
      xml += `<mxCell id="${c.id}-${key}" value="${escAttr(c[key])}" style="edgeLabel;resizable=0;html=1;align=${p.align};verticalAlign=${p.valign};fontSize=12;labelBackgroundColor=none;" vertex="1" connectable="0" parent="${c.id}">`;
      xml += `<mxGeometry x="${x}" relative="1" as="geometry"><mxPoint x="${p.dx}" y="${p.dy}" as="offset"/></mxGeometry></mxCell>`;
    }
    return xml;
  }
  const parent = c.parent || '1';
  return `<mxCell id="${c.id}" value="${escAttr(toHtml(c.text || ''))}" style="${vertexStyle(c)}" vertex="1" parent="${parent}"><mxGeometry x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" as="geometry"/></mxCell>`;
}

/** แปลง table (ER/UML class) เป็น swimlane + แถวลูก */
function expandTables(cells) {
  const out = [];
  for (const c of cells) {
    if (c.kind !== 'table') {
      out.push(c);
      continue;
    }
    out.push(c);
    let y = 28;
    for (const row of c.rows) {
      if (row === '---') {
        out.push({ id: `${c.id}-l${y}`, kind: 'line', x: 0, y, w: c.w, h: 8, text: '', style: {}, parent: c.id, rel: true });
        y += 8;
        continue;
      }
      out.push({ id: `${c.id}-r${y}`, kind: 'row', x: 0, y, w: c.w, h: c.rowH || 24, text: row, style: { fontSize: 12 }, parent: c.id, rel: true });
      y += c.rowH || 24;
    }
  }
  return out;
}

export function toDrawio(pages) {
  const diagrams = pages
    .map((p, i) => {
      const cells = expandTables(p.cells).map(cellXml).join('\n        ');
      return `  <diagram id="page-${i + 1}" name="${escAttr(p.name)}">
    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${p.width}" pageHeight="${p.height}" math="0" shadow="0">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        ${cells}
      </root>
    </mxGraphModel>
  </diagram>`;
    })
    .join('\n');
  return `<mxfile host="Electron" type="device">\n${diagrams}\n</mxfile>\n`;
}

// ───────────────────────── ภาพตัวอย่าง SVG ─────────────────────────
function textSvg(text, cx, cy, { size = 13, bold = false, color = '#111', anchor = 'middle', lineH } = {}) {
  const lines = String(text).split('\n');
  const lh = lineH || size * 1.35;
  const top = cy - ((lines.length - 1) * lh) / 2;
  return lines
    .map((line, i) => {
      const parts = line.split(/\*\*(.+?)\*\*/);
      const spans = parts
        .map((p, j) => (p ? `<tspan font-weight="${j % 2 || bold ? 700 : 400}">${escHtml(p)}</tspan>` : ''))
        .join('');
      return `<text x="${cx}" y="${top + i * lh}" font-size="${size}" font-family="${FONT}" fill="${color}" text-anchor="${anchor}" dominant-baseline="central">${spans}</text>`;
    })
    .join('');
}

/** จุดกึ่งกลางแนวตั้งของข้อความหลายบรรทัดที่ชิดขอบบน */
function topCenter(text, y, size) {
  const n = String(text).split('\n').length;
  const lh = size * 1.35;
  return y + 8 + lh / 2 + ((n - 1) * lh) / 2;
}

function vertexSvg(v, abs) {
  const { x, y } = abs;
  const { w, h } = v;
  const s = v.style;
  const fill = s.fill ?? '#ffffff';
  const stroke = s.stroke ?? '#666666';
  const sw = s.strokeWidth || 1;
  const dash = s.dashed ? ' stroke-dasharray="6 4"' : '';
  const shapeAttr = `fill="${fill === 'none' ? 'none' : fill}" stroke="${stroke === 'none' ? 'none' : stroke}" stroke-width="${sw}"${dash}`;
  const size = s.fontSize || 13;
  const tColor = s.fontColor || '#111';
  const cx = x + w / 2;
  const cy = y + h / 2;
  let shape = '';
  let label = '';
  const centered = () => textSvg(v.text, cx, cy, { size, bold: s.bold, color: tColor });
  switch (v.kind) {
    case 'start':
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${shapeAttr}/>`;
      label = centered();
      break;
    case 'decision':
      shape = `<polygon points="${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}" ${shapeAttr}/>`;
      label = centered();
      break;
    case 'io':
      shape = `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" ${shapeAttr}/>`;
      label = centered();
      break;
    case 'db':
      shape = `<path d="M${x},${y + 8} a${w / 2},8 0 0 1 ${w},0 v${h - 16} a${w / 2},8 0 0 1 ${-w},0 z" ${shapeAttr}/><path d="M${x},${y + 8} a${w / 2},8 0 0 0 ${w},0" fill="none" stroke="${stroke}"/>`;
      label = textSvg(v.text, cx, cy + 4, { size, bold: s.bold, color: tColor });
      break;
    case 'doc':
      shape = `<path d="M${x},${y} h${w} v${h * 0.85} q${-w / 4},${-h * 0.2} ${-w / 2},0 t${-w / 2},0 z" ${shapeAttr}/>`;
      label = textSvg(v.text, cx, cy - h * 0.06, { size, bold: s.bold, color: tColor });
      break;
    case 'ellipse':
      shape = `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" ${shapeAttr}/>`;
      label = centered();
      break;
    case 'actor': {
      const r = w * 0.22;
      shape = `<g fill="none" stroke="${stroke}" stroke-width="1.5"><circle cx="${cx}" cy="${y + r}" r="${r}" fill="${fill}"/><line x1="${cx}" y1="${y + 2 * r}" x2="${cx}" y2="${y + h * 0.65}"/><line x1="${x}" y1="${y + h * 0.4}" x2="${x + w}" y2="${y + h * 0.4}"/><line x1="${cx}" y1="${y + h * 0.65}" x2="${x}" y2="${y + h}"/><line x1="${cx}" y1="${y + h * 0.65}" x2="${x + w}" y2="${y + h}"/></g>`;
      label = textSvg(v.text, cx, y + h + 10 + ((String(v.text).split('\n').length - 1) * size * 1.35) / 2, { size, bold: true, color: tColor });
      break;
    }
    case 'boundary':
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${shapeAttr}/>`;
      label = textSvg(v.text, cx, y + 20, { size, bold: true, color: tColor });
      break;
    case 'table':
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${shapeAttr}/><rect x="${x}" y="${y}" width="${w}" height="28" fill="${fill}" stroke="${stroke}"/>`;
      label = textSvg(v.text, cx, y + 14, { size, bold: true, color: tColor });
      break;
    case 'row':
      label = textSvg(v.text, x + 6, cy, { size: 12, anchor: 'start', color: tColor });
      break;
    case 'line':
      shape = `<line x1="${x}" y1="${y + 4}" x2="${x + w}" y2="${y + 4}" stroke="#666666"/>`;
      break;
    case 'text': {
      const anchor = s.align === 'left' ? 'start' : s.align === 'right' ? 'end' : 'middle';
      const tx = anchor === 'start' ? x + 6 : anchor === 'end' ? x + w - 4 : cx;
      label = textSvg(v.text, tx, s.valign === 'top' ? topCenter(v.text, y, size) : cy, { size, bold: s.bold, color: tColor, anchor });
      break;
    }
    default: {
      const rx = s.radius ? Math.min(s.radius, h / 2) : 0;
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${shapeAttr}/>`;
      if (v.text) {
        const anchor = s.align === 'left' ? 'start' : s.align === 'right' ? 'end' : 'middle';
        const tx = anchor === 'start' ? x + 8 : anchor === 'end' ? x + w - 8 : cx;
        label = textSvg(v.text, tx, s.valign === 'top' ? topCenter(v.text, y, size) : cy, { size, bold: s.bold, color: tColor, anchor });
      }
    }
  }
  return shape + label;
}

/** จุดบนขอบกล่องตามสัดส่วน [rx, ry] */
const portOf = (b, [rx, ry]) => [b.x + b.w * rx, b.y + b.h * ry];

/** จุดออก/เข้าอัตโนมัติ (กรณีไม่ได้กำหนด) — เลือกด้านที่หันหากัน */
function autoPort(from, to) {
  const dx = to.x + to.w / 2 - (from.x + from.w / 2);
  const dy = to.y + to.h / 2 - (from.y + from.h / 2);
  if (Math.abs(dy) >= Math.abs(dx)) return dy > 0 ? [0.5, 1] : [0.5, 0];
  return dx > 0 ? [1, 0.5] : [0, 0.5];
}

/** สร้างเส้นตั้งฉาก: ระหว่างจุดที่ไม่อยู่แนวเดียวกัน แทรกมุมเลี้ยว */
function orthogonal(points, firstVertical) {
  const out = [points[0]];
  let vertical = firstVertical;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = out[out.length - 1];
    const [bx, by] = points[i];
    if (ax !== bx && ay !== by) out.push(vertical ? [ax, by] : [bx, ay]);
    out.push([bx, by]);
    const [px, py] = out[out.length - 2];
    vertical = !(py === by); // ส่วนล่าสุดเป็นแนวนอน → ต่อไปเริ่มแนวตั้ง
    if (px === bx) vertical = false;
  }
  return out;
}

function pointAlong(pts, t) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(len);
    total += len;
  }
  let target = total * t;
  for (let i = 0; i < segs.length; i += 1) {
    if (target <= segs[i] || i === segs.length - 1) {
      const r = segs[i] ? target / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
    }
    target -= segs[i];
  }
  return pts[0];
}

const MARKERS = `
  <marker id="m-block" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#333"/></marker>
  <marker id="m-hollow" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0,0 L12,6 L0,12 z" fill="#fff" stroke="#333"/></marker>
  <marker id="m-open" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10" fill="none" stroke="#333" stroke-width="1.5"/></marker>
  <marker id="m-diamond" viewBox="0 0 16 10" refX="16" refY="5" markerWidth="16" markerHeight="10" orient="auto-start-reverse"><path d="M0,5 L8,0 L16,5 L8,10 z" fill="#333"/></marker>
  <marker id="m-ERmany" viewBox="0 0 14 14" refX="14" refY="7" markerWidth="14" markerHeight="14" orient="auto-start-reverse"><path d="M0,7 L14,0 M0,7 L14,7 M0,7 L14,14" fill="none" stroke="#333" stroke-width="1.3"/></marker>
  <marker id="m-ERone" viewBox="0 0 14 14" refX="14" refY="7" markerWidth="14" markerHeight="14" orient="auto-start-reverse"><path d="M4,0 L4,14 M9,0 L9,14 M0,7 L14,7" fill="none" stroke="#333" stroke-width="1.3"/></marker>`;

export function toSvg(page) {
  const cells = expandTables(page.cells);
  const byId = new Map(cells.map((c) => [c.id, c]));
  const absOf = (c) => {
    if (!c.rel) return { x: c.x, y: c.y };
    const p = byId.get(c.parent);
    return { x: p.x + c.x, y: p.y + c.y };
  };
  const boxOf = (id) => {
    const c = byId.get(id);
    return { ...absOf(c), w: c.w, h: c.h };
  };

  const shapes = cells.filter((c) => !c.edge).map((c) => vertexSvg(c, absOf(c)));
  const edges = cells
    .filter((c) => c.edge)
    .map((e) => {
      const sb = boxOf(e.source);
      const tb = boxOf(e.target);
      const exit = e.exit || autoPort(sb, tb);
      const entry = e.entry || autoPort(tb, sb);
      const raw = [portOf(sb, exit), ...(e.points || []), portOf(tb, entry)];
      const pts = e.straight ? raw : orthogonal(raw, exit[1] === 0 || exit[1] === 1);
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
      const end = (e.endArrow || 'block') === 'none' ? '' : ` marker-end="url(#m-${e.endArrow || 'block'})"`;
      const start = e.startArrow && e.startArrow !== 'none' ? ` marker-start="url(#m-${e.startArrow})"` : '';
      let out = `<path d="${d}" fill="none" stroke="#333" stroke-width="1.3"${e.dashed ? ' stroke-dasharray="6 4"' : ''}${end}${start}/>`;
      if (e.label) {
        const [lx, ly] = pointAlong(pts, ((e.labelAt || 0) + 1) / 2);
        const lines = String(e.label).split('\n');
        const wMax = Math.max(...lines.map((l) => l.length)) * 7.5 + 8;
        out += `<rect x="${lx - wMax / 2}" y="${ly - (lines.length * 17) / 2}" width="${wMax}" height="${lines.length * 17}" fill="#fff"/>`;
        out += textSvg(e.label, lx, ly, { size: 12 });
      }
      const ends = [
        ['startLabel', pts[0], pts[1]],
        ['endLabel', pts[pts.length - 1], pts[pts.length - 2]],
      ];
      for (const [key, p, q] of ends) {
        if (!e[key]) continue;
        const horizontal = p[1] === q[1];
        const dx = horizontal ? (q[0] > p[0] ? 14 : -14) : 10;
        const dy = horizontal ? -10 : q[1] > p[1] ? 16 : -16;
        out += textSvg(e[key], p[0] + dx, p[1] + dy, { size: 12, anchor: horizontal ? 'middle' : 'start' });
      }
      return out;
    });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}">
<defs>${MARKERS}</defs>
<rect width="100%" height="100%" fill="#ffffff"/>
${shapes.join('\n')}
${edges.join('\n')}
</svg>
`;
}
