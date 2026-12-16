/**
 * Draws the picture a reader shares: their book standing on a ledge, a quote or
 * an answer on a ruled page, or a year of books on shelves, in the app's own
 * colors and type.
 */
import { THEMES, DEFAULT_THEME, mix } from './themes';
import { highlight } from './highlights';
import { formatReadingDate } from './readingDates';

export const WIDTH = 1080;
export const SHAPES = { post: 1350, story: 1920 };

const DISPLAY = '"Fraunces Variable", Georgia, serif';
const TEXT = '"Inter Variable", system-ui, sans-serif';
const RTL = /\p{Script=Arabic}|\p{Script=Hebrew}/u;

/** Canvas doesn't wait for web fonts, so load the ones this text needs first. */
export const loadFonts = (text) =>
  Promise.all([`600 60px ${DISPLAY}`, `400 60px ${DISPLAY}`, `500 34px ${TEXT}`].map((f) => document.fonts.load(f, text))).catch(() => {});

function palette(themeId, night) {
  const v = (THEMES[themeId] || THEMES[DEFAULT_THEME]).vars;
  const b = (n) => v[`--color-brand-${n}`];
  const wall = night ? mix('#140d0a', b(700), 0.55) : mix(v['--color-paper'], b(200), 0.62);
  const ink = night ? '#FBF3E6' : '#2B201A';
  return {
    wall, ink, night,
    soft: mix(ink, wall, 0.22),
    wood: [b(400), b(500), b(600), b(700)],
    star: night ? '#F0BE62' : b(500),
    starOff: mix(ink, wall, 0.78),
    page: night ? '#FBF1DF' : '#FFFDF9',
    pageInk: '#2B201A',
    pageSoft: '#6B5A4E',
    rule: mix('#FFFDF9', b(300), 0.42),
    margin: '#DDA3A2',
    pot: b(500),
    cover: b(600),
  };
}

/** Split text into lines that fit; words longer than a line (or CJK) break anywhere. */
export function wrapText(measure, text, width) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (measure(next) <= width) { line = next; continue; }
      if (line) lines.push(line);
      line = word;
      while (measure(line) > width && [...line].length > 1) {
        const chars = [...line];
        let n = 1;
        while (n < chars.length && measure(chars.slice(0, n + 1).join('')) <= width) n += 1;
        lines.push(chars.slice(0, n).join(''));
        line = chars.slice(n).join('');
      }
    }
    lines.push(line);
  }
  while (lines.length > 1 && !lines.at(-1)) lines.pop();
  return lines;
}

/** The largest of `sizes` at which the text fits; cut short with "…" if none does. */
function fit(ctx, text, { width, height, sizes, leading, font }) {
  let size;
  let lines;
  for (size of sizes) {
    ctx.font = font(size);
    lines = wrapText((s) => ctx.measureText(s).width, text, width);
    if (lines.length * size * leading <= height) return { size, lines, cut: false };
  }
  lines = lines.slice(0, Math.max(1, Math.floor(height / (size * leading))));
  let last = lines.at(-1).replace(/[\s.,;:]+$/, '');
  while (last && ctx.measureText(`${last}…`).width > width) last = [...last].slice(0, -1).join('');
  lines[lines.length - 1] = `${last}…`;
  return { size, lines, cut: true };
}

function shadow(ctx, blur, y, alpha) {
  ctx.shadowColor = `rgba(45, 25, 10, ${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = y;
}

function drawWall(ctx, c, H) {
  ctx.fillStyle = c.wall;
  ctx.fillRect(0, 0, WIDTH, H);
  const light = ctx.createRadialGradient(WIDTH * 0.22, H * 0.12, 0, WIDTH * 0.22, H * 0.12, WIDTH * 1.05);
  light.addColorStop(0, c.night ? 'rgba(255, 205, 125, 0.42)' : 'rgba(255, 255, 255, 0.55)');
  light.addColorStop(1, c.night ? 'rgba(255, 205, 125, 0)' : 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, WIDTH, H);
}

function drawLedge(ctx, c, y) {
  const wood = ctx.createLinearGradient(0, y, 0, y + 32);
  wood.addColorStop(0, c.wood[0]);
  wood.addColorStop(0.22, c.wood[1]);
  wood.addColorStop(0.26, c.wood[2]);
  wood.addColorStop(1, c.wood[3]);
  ctx.save();
  shadow(ctx, 34, 18, c.night ? 0.6 : 0.35);
  ctx.fillStyle = wood;
  ctx.fillRect(-60, y, WIDTH + 120, 32);
  ctx.restore();
}

/** A book standing with its foot at `foot`. Without a picture it gets a plain cover with its title. */
function drawBook(ctx, c, book, cover, x, foot, h) {
  const w = (h * 2) / 3;
  const y = foot - h;
  ctx.save();
  shadow(ctx, h * 0.06, h * 0.03, 0.45);
  ctx.fillStyle = c.cover;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.clip();
  if (cover) {
    // Fill the book without stretching, as covers do in the app.
    const scale = Math.max(w / cover.width, h / cover.height);
    ctx.drawImage(cover, x + (w - cover.width * scale) / 2, y + (h - cover.height * scale) / 2, cover.width * scale, cover.height * scale);
  } else if (h > 300) {
    ctx.fillStyle = '#FFFFFF';
    const t = fit(ctx, book.title, { width: w - 70, height: h * 0.5, sizes: [46, 38, 32, 26], leading: 1.2, font: (s) => `600 ${s}px ${DISPLAY}` });
    ctx.textAlign = 'left';
    t.lines.forEach((line, i) => ctx.fillText(line, x + 42, foot - 36 - (t.lines.length - 1 - i) * t.size * 1.2));
  }
  const hinge = ctx.createLinearGradient(x, 0, x + w, 0);
  [[0, 'rgba(255,255,255,0.22)'], [0.015, 'rgba(255,255,255,0.22)'], [0.035, 'rgba(0,0,0,0.16)'], [0.05, 'rgba(0,0,0,0.16)'], [0.08, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']].forEach(([at, col]) => hinge.addColorStop(at, col));
  ctx.fillStyle = hinge;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  return w;
}

/** The plant from the nook's windowsill. */
function drawPlant(ctx, c, x, foot, scale) {
  ctx.save();
  ctx.translate(x - 540 * scale, foot - 189 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5D8A5F';
  ctx.fill(new Path2D('M538 176c-2-14-12-16-14-24 10 2 14 10 15 16 0-10 4-20 13-24 0 12-6 18-10 32z'));
  ctx.fillStyle = c.pot;
  ctx.fill(new Path2D('M529 174h22l-3 15h-16z'));
  ctx.restore();
}

function drawStars(ctx, c, rating, cx, y, size) {
  const star = new Path2D('M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z');
  const step = size * 1.18;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(cx - (step * 5 - (step - size)) / 2 + i * step, y);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = c.starOff;
    ctx.fill(star);
    ctx.beginPath();
    ctx.rect(0, 0, 24 * Math.max(0, Math.min(1, rating - i)), 24);
    ctx.clip();
    ctx.fillStyle = c.star;
    ctx.fill(star);
    ctx.restore();
  }
}

/** The logo in one color, without the empty space around it. */
function drawLogo(ctx, c, logo, cx, bottom, maxH) {
  const { naturalWidth: w, naturalHeight: h } = logo || {};
  if (!w) return;
  const o = new OffscreenCanvas(w, h);
  const p = o.getContext('2d');
  p.drawImage(logo, 0, 0);
  const { data } = p.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let i = 3, n = 0; i < data.length; i += 4, n++) {
    if (data[i] < 13) continue;
    const x = n % w;
    const y = (n - x) / w;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 <= x0) return;
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = c.soft;
  p.fillRect(0, 0, w, h);
  const scale = maxH / (y1 - y0 + 1);
  const dw = (x1 - x0 + 1) * scale;
  ctx.drawImage(o, x0, y0, x1 - x0 + 1, y1 - y0 + 1, cx - dw / 2, bottom - maxH, dw, maxH);
}

function drawBookCard(ctx, c, H, { book, cover, logo }) {
  const ledge = Math.round(H * 0.53);
  const h = ledge - 120 - (H - SHAPES.post) * 0.18;
  const w = (h * 2) / 3;
  drawLedge(ctx, c, ledge);
  drawBook(ctx, c, book, cover, (WIDTH - w) / 2, ledge, h);
  drawPlant(ctx, c, (WIDTH + w) / 2 + 130, ledge, 4.2);

  const top = ledge + 32;
  const bottom = H - 190;
  const below = 62 + (book.rating ? 104 : 0) + 58; // author, stars, facts
  const title = fit(ctx, book.title, { width: WIDTH - 200, height: Math.min(260, bottom - top - 30 - below), sizes: [84, 74, 64, 54, 46, 40], leading: 1.1, font: (s) => `600 ${s}px ${DISPLAY}` });
  const facts = [`${(book.totalPages || 0).toLocaleString()} pages`, book.finishedAt ? `finished ${formatReadingDate(book.finishedAt)}` : ''].filter(Boolean).join(', ');
  const parts = title.lines.length * title.size * 1.1 + below;
  let y = top + Math.max(30, (bottom - top - parts) / 2) + title.size * 0.9;
  ctx.textAlign = 'center';
  ctx.fillStyle = c.ink;
  ctx.font = `600 ${title.size}px ${DISPLAY}`;
  for (const line of title.lines) { ctx.fillText(line, WIDTH / 2, y); y += title.size * 1.1; }
  ctx.fillStyle = c.soft;
  const by = fit(ctx, book.author, { width: WIDTH - 200, height: 50, sizes: [40, 34], leading: 1.2, font: (s) => `500 ${s}px ${TEXT}` });
  ctx.fillText(by.lines[0], WIDTH / 2, y);
  y += 62;
  if (book.rating) { drawStars(ctx, c, book.rating, WIDTH / 2, y - 22, 66); y += 104; }
  ctx.fillStyle = c.soft;
  ctx.font = `500 32px ${TEXT}`;
  ctx.fillText(facts, WIDTH / 2, y);
  drawLogo(ctx, c, logo, WIDTH / 2, H - 62, 84);
  return { cut: title.cut };
}

/** The arrangement of `n` covers on ledges that lets them stand tallest. */
export function shelveCovers(n, width, height) {
  let best = { rows: 1, perRow: n, h: 0 };
  for (let rows = 1; rows <= Math.min(n, 6); rows++) {
    const perRow = Math.ceil(n / rows);
    const h = Math.min(height / rows - 62, ((width - (perRow - 1) * 18) / perRow) * 1.5, 470);
    if (h > best.h) best = { rows, perRow, h };
  }
  return best;
}

export const MOST_COVERS = 40;

/** The whole year on shelves. `covers` are images (or null) matching `year.finished`. */
function drawYearCard(ctx, c, H, { year, covers, logo, favorite }) {
  const { finished } = year;
  const n = Math.min(finished.length, MOST_COVERS);
  const first = finished.length - n; // the latest ones, if they don't all fit
  ctx.textAlign = 'center';
  ctx.fillStyle = c.ink;
  ctx.font = `600 96px ${DISPLAY}`;
  const top = H > 1500 ? 200 : 100;
  ctx.fillText(`My ${year.year} in books`, WIDTH / 2, top + 70);

  const foot = H - 330;
  const start = top + 130;
  const { rows, perRow, h } = shelveCovers(n, WIDTH - 180, foot - start);
  const w = (h * 2) / 3;
  const used = rows * (h + 62);
  let y = start + (foot - start - used) / 2 + h + 10;
  for (let r = 0; r < rows; r++) {
    const count = Math.min(perRow, n - r * perRow);
    drawLedge(ctx, c, y);
    let x = (WIDTH - (count * w + (count - 1) * 18)) / 2;
    for (let i = 0; i < count; i++) {
      const k = first + r * perRow + i;
      drawBook(ctx, { ...c, cover: c.wood[k % 4] }, finished[k], covers[k], x, y, h);
      x += w + 18;
    }
    y += h + 62;
  }

  const num = (v) => v.toLocaleString();
  ctx.textAlign = 'center';
  ctx.fillStyle = c.ink;
  ctx.font = `600 52px ${DISPLAY}`;
  ctx.fillText(`${num(finished.length)} book${finished.length === 1 ? '' : 's'}, ${num(year.pages)} pages`, WIDTH / 2, H - 236);
  if (favorite) {
    ctx.fillStyle = c.soft;
    const t = fit(ctx, `Favorite: ${favorite}`, { width: WIDTH - 200, height: 50, sizes: [36, 32], leading: 1.2, font: (s) => `500 ${s}px ${TEXT}` });
    ctx.fillText(t.lines[0], WIDTH / 2, H - 178);
  }
  drawLogo(ctx, c, logo, WIDTH / 2, H - 52, 78);
  return { cut: false };
}

function drawPageCard(ctx, c, H, { book, cover, logo, text, question, color, page }) {
  const ledge = H - 190;
  const small = H > 1500 ? 300 : 225;
  const sheet = { x: 80, y: H > 1500 ? 170 : 80, w: WIDTH - 160 };
  sheet.h = ledge - small - 70 - sheet.y;
  const rtl = RTL.test(text);
  const left = sheet.x + (rtl ? 60 : 150);
  const width = sheet.w - 210;
  const start = rtl ? left + width : left;

  // Question first, then the answer on the lines below it.
  let top = sheet.y + 36;
  let asked = null;
  if (question) {
    asked = fit(ctx, question, { width, height: sheet.h * 0.34, sizes: [38, 34, 30, 27], leading: 1.35, font: (s) => `500 ${s}px ${TEXT}` });
    top += asked.lines.length * asked.size * 1.35 + 34;
  }
  const leading = 1.5;
  const body = fit(ctx, text, { width, height: sheet.y + sheet.h - 30 - top, sizes: [78, 68, 60, 52, 46, 40, 35, 31], leading, font: (s) => `400 ${s}px ${DISPLAY}` });
  const step = body.size * leading;

  ctx.save();
  shadow(ctx, 40, 20, c.night ? 0.55 : 0.28);
  ctx.fillStyle = c.page;
  ctx.beginPath();
  ctx.roundRect(sheet.x, sheet.y, sheet.w, sheet.h, rtl ? [40, 10, 10, 40] : [10, 40, 40, 10]);
  ctx.fill();
  ctx.restore();

  const room = Math.floor((sheet.y + sheet.h - 30 - top) / step);
  const first = top + Math.max(0, Math.floor((room - body.lines.length) / 2)) * step + body.size * 1.05;
  ctx.strokeStyle = c.rule;
  ctx.lineWidth = 2;
  for (let y = first + body.size * 0.3 - Math.floor((first - top) / step) * step; y < sheet.y + sheet.h - 12; y += step) {
    ctx.beginPath();
    ctx.moveTo(sheet.x, y);
    ctx.lineTo(sheet.x + sheet.w, y);
    ctx.stroke();
  }
  ctx.fillStyle = c.margin;
  ctx.fillRect(rtl ? sheet.x + sheet.w - 112 : sheet.x + 110, sheet.y, 2.5, sheet.h);

  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  if (asked) {
    ctx.fillStyle = c.pageSoft;
    ctx.font = `500 ${asked.size}px ${TEXT}`;
    asked.lines.forEach((line, i) => ctx.fillText(line, start, sheet.y + 36 + asked.size * (1.05 + i * 1.35)));
  }
  ctx.font = `400 ${body.size}px ${DISPLAY}`;
  body.lines.forEach((line, i) => {
    const y = first + i * step;
    if (color && line) {
      const w = ctx.measureText(line).width + 24;
      ctx.fillStyle = highlight(color).bg;
      ctx.fillRect(rtl ? start - w + 12 : start - 12, y - body.size * 0.92, w, body.size * 1.22);
    }
    ctx.fillStyle = c.pageInk;
    ctx.fillText(line, start, y);
  });

  ctx.direction = 'ltr';
  drawLedge(ctx, c, ledge);
  const w = drawBook(ctx, c, book, cover, 110, ledge, small);
  const x = 110 + w + 44;
  ctx.textAlign = 'left';
  const title = fit(ctx, book.title, { width: WIDTH - x - 90, height: small - 70, sizes: [46, 40, 34, 30], leading: 1.15, font: (s) => `600 ${s}px ${DISPLAY}` });
  const by = fit(ctx, `${book.author}${page ? `, page ${page}` : ''}`, { width: WIDTH - x - 90, height: 44, sizes: [32, 28], leading: 1.2, font: (s) => `500 ${s}px ${TEXT}` });
  let y = ledge - 34;
  ctx.fillStyle = c.soft;
  ctx.fillText(by.lines[0], x, y);
  y -= 52;
  ctx.fillStyle = c.ink;
  ctx.font = `600 ${title.size}px ${DISPLAY}`;
  [...title.lines].reverse().forEach((line) => { ctx.fillText(line, x, y); y -= title.size * 1.15; });
  drawLogo(ctx, c, logo, WIDTH / 2, H - 44, 78);
  return { cut: body.cut };
}

/**
 * Draw one picture. `card` is { kind: 'book' | 'quote' | 'reflection', book,
 * cover?, logo?, text?, question?, color?, page? }, or { kind: 'year', year,
 * covers, logo, favorite? }. Returns { cut: true } if the
 * words didn't all fit.
 */
export function drawShareCard(ctx, card, { theme, night = false, shape = 'post' }) {
  const H = SHAPES[shape];
  const c = palette(theme, night);
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  drawWall(ctx, c, H);
  const draw = { book: drawBookCard, year: drawYearCard }[card.kind] || drawPageCard;
  const result = draw(ctx, c, H, card);
  ctx.restore();
  return result;
}

/** "Season of Migration" → "season-of-migration-quote.png", in any alphabet. */
export function pictureName(book, kind) {
  const name = book.title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${[name || 'booknook', kind === 'book' ? '' : kind].filter(Boolean).join('-')}.png`;
}

/** What was asked, without the "You saved this line from…" introduction. */
export function questionForCard(prompt = '') {
  const parts = prompt.split(/\n{2,}/);
  return (parts.length > 2 ? parts.slice(1) : parts.slice(-1)).join('\n');
}
