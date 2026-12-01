import { CROPS, CROP_BY_ID, SEASONS, BED_COLS, BED_ROWS, BED_COUNT, TOOLS } from './config.js';
import { STAGE, season, seasonProgress, score, gardenValue } from './world.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function box(x, y, w, h) { return { x, y, w, h }; }

export function layout(w, h) {
  const W = w, H = h;
  const hudH = Math.max(64, Math.min(96, h * 0.13));
  const panelW = Math.max(150, Math.min(220, w * 0.24));
  const stripH = 34;
  const gx = 18, gy = hudH + 16;
  const gw = W - panelW - gx * 2 - 12;
  const gh = H - gy - stripH - 20;
  const cellW = gw / BED_COLS, cellH = gh / BED_ROWS;
  const beds = [];
  for (let r = 0; r < BED_ROWS; r++) {
    for (let c = 0; c < BED_COLS; c++) {
      const pad = Math.min(cellW, cellH) * 0.09;
      beds.push(box(gx + c * cellW + pad, gy + r * cellH + pad, cellW - pad * 2, cellH - pad * 2));
    }
  }
  const px = W - panelW - 8;
  const py = hudH + 12;
  const bw = panelW - 16;
  const bh = 34;
  const gap = 8;
  let y = py + 30;
  const tools = {};
  for (const t of TOOLS) { tools[t] = box(px, y, bw, bh); y += bh + gap; }
  y += 6;
  const seeds = {};
  for (const c of CROPS) { seeds[c.id] = box(px, y, bw, bh); y += bh + gap; }
  const nextDay = box(px, H - stripH - 20 - 44, bw, 44);
  return { beds, tools, seeds, nextDay, W, H, panelW, hudH, stripH };
}

function stageOf(b) {
  if (b.withered) return STAGE.WITHERED;
  if (!b.crop) return STAGE.EMPTY;
  const gd = CROP_BY_ID[b.crop].growthDays;
  if (b.growth <= 0) return STAGE.SEED;
  if (b.growth < gd * 0.4) return STAGE.SPROUT;
  if (b.growth < gd) return STAGE.LEAFY;
  return STAGE.RIPE;
}

function drawSky(ctx, L, s, t) {
  const g = ctx.createLinearGradient(0, 0, 0, L.H);
  g.addColorStop(0, s.sky[0]);
  g.addColorStop(1, s.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L.W, L.H);
  const cx = L.W * 0.78, cy = L.hudH + 60;
  ctx.save();
  ctx.globalAlpha = 0.9;
  const sg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
  sg.addColorStop(0, '#fffbe0');
  sg.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(cx, cy, 46, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = s.tint;
  ctx.globalAlpha = 0.18;
  ctx.fillRect(0, 0, L.W, L.H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(90,140,80,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, L.H * 0.55);
  for (let x = 0; x <= L.W; x += 40) ctx.lineTo(x, L.H * 0.5 + Math.sin(x * 0.01 + t * 0.0002) * 22);
  ctx.lineTo(L.W, L.H); ctx.lineTo(0, L.H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(70,120,60,0.7)';
  ctx.beginPath();
  ctx.moveTo(0, L.H * 0.62);
  for (let x = 0; x <= L.W; x += 30) ctx.lineTo(x, L.H * 0.6 + Math.cos(x * 0.013) * 16);
  ctx.lineTo(L.W, L.H); ctx.lineTo(0, L.H); ctx.closePath(); ctx.fill();
}

function drawFence(ctx, L) {
  const y = L.hudH + 8;
  ctx.fillStyle = 'rgba(150,110,70,0.85)';
  ctx.fillRect(0, y, L.W, 6);
  for (let x = 6; x < L.W; x += 26) {
    ctx.fillRect(x, y - 14, 6, 26);
  }
}

function drawBed(ctx, b, bed, hover, t) {
  const cx = bed.x + bed.w / 2, cy = bed.y + bed.h / 2;
  const r = Math.min(bed.w, bed.h) * 0.42;
  ctx.save();
  ctx.fillStyle = b.water > 0 ? '#4a3220' : '#6b4a2e';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.35, r * 1.05, r * 0.55, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = b.water > 0 ? '#3a2718' : '#5a3d26';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.25, r * 0.9, r * 0.45, 0, 0, TAU);
  ctx.fill();
  if (hover) {
    ctx.strokeStyle = 'rgba(255,255,200,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.3, r * 1.1, r * 0.6, 0, 0, TAU);
    ctx.stroke();
  }
  const st = stageOf(b);
  const crop = b.crop ? CROP_BY_ID[b.crop] : null;
  const sway = Math.sin(t * 0.002 + b.sway) * 0.12;
  ctx.translate(cx, cy + r * 0.2);
  if (st === STAGE.SEED) {
    ctx.fillStyle = crop.colors.seed;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc((i - 1) * r * 0.3, 0, r * 0.08, 0, TAU);
      ctx.fill();
    }
  } else if (st === STAGE.SPROUT) {
    ctx.strokeStyle = crop.colors.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 10, -r * 0.35); ctx.stroke();
    ctx.fillStyle = crop.colors.sprout;
    ctx.beginPath(); ctx.ellipse(sway * 10, -r * 0.35, r * 0.14, r * 0.08, sway, 0, TAU); ctx.fill();
  } else if (st === STAGE.LEAFY) {
    ctx.strokeStyle = crop.colors.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 14, -r * 0.6); ctx.stroke();
    ctx.fillStyle = crop.colors.leafy;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(sway * 14 + i * r * 0.22, -r * 0.5, r * 0.2, r * 0.1, i * 0.6 + sway, 0, TAU);
      ctx.fill();
    }
  } else if (st === STAGE.RIPE) {
    ctx.strokeStyle = crop.colors.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 14, -r * 0.7); ctx.stroke();
    ctx.fillStyle = crop.colors.leafy;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(sway * 14 + i * r * 0.24, -r * 0.55, r * 0.22, r * 0.1, i * 0.6 + sway, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = crop.colors.ripe;
    ctx.beginPath(); ctx.arc(sway * 14, -r * 0.85, r * 0.26, 0, TAU); ctx.fill();
    ctx.fillStyle = crop.colors.ripeAccent;
    ctx.beginPath(); ctx.arc(sway * 14 - r * 0.08, -r * 0.9, r * 0.08, 0, TAU); ctx.fill();
  } else if (st === STAGE.WITHERED) {
    ctx.strokeStyle = '#8a8070';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.2, -r * 0.3, r * 0.35, -r * 0.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-r * 0.2, -r * 0.3, -r * 0.35, -r * 0.1); ctx.stroke();
  }
  ctx.restore();
  if (b.water > 0) {
    ctx.fillStyle = '#5fc8ff';
    ctx.beginPath(); ctx.arc(bed.x + bed.w - 12, bed.y + 12, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(bed.x + bed.w - 14, bed.y + 10, 2, 0, TAU); ctx.fill();
  }
}

function drawHud(ctx, L, w, s, prog) {
  ctx.fillStyle = 'rgba(30,40,30,0.82)';
  ctx.fillRect(0, 0, L.W, L.hudH);
  ctx.fillStyle = '#e8f0d8';
  ctx.font = 'bold 11px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('SUNPATCH GARDEN', 16, 10);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Day ' + w.day, 16, 26);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#c8d8b0';
  ctx.fillText(s.name, 16 + ctx.measureText('Day ' + w.day).width + 40, 34);
  const chipW = 62, chipY = 10;
  SEASONS.forEach((se, i) => {
    const x = L.W - L.panelW - 8 - (SEASONS.length - i) * (chipW + 6);
    ctx.fillStyle = i === w.seasonIndex ? 'rgba(255,220,120,0.9)' : 'rgba(255,255,255,0.12)';
    rr(ctx, x, chipY, chipW, 22, 6); ctx.fill();
    ctx.fillStyle = i === w.seasonIndex ? '#3a2a10' : '#dfe8d0';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(se.name, x + chipW / 2, chipY + 6);
    ctx.textAlign = 'left';
  });
  const barW = 180, bx = L.W - L.panelW - 8 - barW;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rr(ctx, bx, chipY + 28, barW, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  rr(ctx, bx, chipY + 28, barW * prog, 8, 4); ctx.fill();
}

function drawPanel(ctx, L, w, ui) {
  const px = L.W - L.panelW - 8;
  ctx.fillStyle = 'rgba(25,32,25,0.85)';
  rr(ctx, px - 4, L.hudH + 6, L.panelW, L.H - L.hudH - 12, 10); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath(); ctx.arc(px + 14, L.hudH + 26, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6a10';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', px + 14, L.hudH + 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(String(w.coins), px + 30, L.hudH + 19);
  const labels = { seed: 'Seed Packet', can: 'Watering Can', harvest: 'Harvest', sell: 'Sell' };
  for (const t of TOOLS) {
    const b = L.tools[t];
    const sel = w.selectedTool === t;
    ctx.fillStyle = sel ? 'rgba(255,215,110,0.85)' : 'rgba(255,255,255,0.1)';
    rr(ctx, b.x, b.y, b.w, b.h, 7); ctx.fill();
    ctx.fillStyle = sel ? '#2a2010' : '#dfe8d0';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(labels[t], b.x + 10, b.y + 11);
  }
  ctx.fillStyle = '#c8d8b0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('SEEDS', px + 4, L.tools.sell.y + 44);
  for (const c of CROPS) {
    const b = L.seeds[c.id];
    const sel = w.selectedSeed === c.id;
    ctx.fillStyle = sel ? 'rgba(140,200,120,0.85)' : 'rgba(255,255,255,0.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 7); ctx.fill();
    ctx.fillStyle = c.colors.ripe;
    ctx.beginPath(); ctx.arc(b.x + 14, b.y + b.h / 2, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = sel ? '#102010' : '#dfe8d0';
    ctx.font = '11px sans-serif';
    ctx.fillText(c.name, b.x + 28, b.y + 11);
    ctx.textAlign = 'right';
    ctx.fillText('x' + (w.seeds[c.id] || 0), b.x + b.w - 8, b.y + 11);
    ctx.textAlign = 'left';
  }
  const by = L.seeds[CROPS[CROPS.length - 1].id].y + 42;
  ctx.fillStyle = '#c8d8b0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('BASKET', px + 4, by);
  let bx2 = px + 4;
  for (const c of CROPS) {
    const n = w.produce[c.id] || 0;
    if (!n) continue;
    ctx.fillStyle = c.colors.ripe;
    ctx.beginPath(); ctx.arc(bx2 + 7, by + 20, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '10px sans-serif';
    ctx.fillText('x' + n, bx2 + 16, by + 16);
    bx2 += 46;
  }
  const nd = L.nextDay;
  ctx.fillStyle = 'rgba(120,200,120,0.9)';
  rr(ctx, nd.x, nd.y, nd.w, nd.h, 8); ctx.fill();
  ctx.fillStyle = '#102010';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Next Day', nd.x + nd.w / 2, nd.y + 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c8d8b0';
  ctx.font = '11px sans-serif';
  ctx.fillText('Score ' + score(w) + '  Value ' + gardenValue(w), px + 4, nd.y - 18);
}

function drawCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#9fb8c8';
  rr(ctx, -14, -8, 28, 20, 5); ctx.fill();
  ctx.fillStyle = '#7f98a8';
  ctx.fillRect(-14, -8, 28, 5);
  ctx.strokeStyle = '#9fb8c8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(28, -12); ctx.stroke();
  ctx.beginPath(); ctx.arc(-4, -8, 8, Math.PI, TAU); ctx.stroke();
  ctx.fillStyle = '#bfe8ff';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(30 + i * 4, -8 + i * 6, 2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawStrip(ctx, L, msg) {
  const y = L.H - L.stripH - 6;
  ctx.fillStyle = 'rgba(20,26,20,0.8)';
  rr(ctx, 12, y, L.W - L.panelW - 36, L.stripH, 8); ctx.fill();
  ctx.fillStyle = '#e8f0d8';
  ctx.font = '13px sans-serif';
  ctx.fillText(msg || '', 24, y + 10);
}

function overlay(ctx, L, title, lines, sub) {
  ctx.fillStyle = 'rgba(10,16,10,0.72)';
  ctx.fillRect(0, 0, L.W, L.H);
  const pw = Math.min(440, L.W - 60), ph = 300;
  const px = (L.W - pw) / 2, py = (L.H - ph) / 2;
  ctx.fillStyle = 'rgba(40,52,36,0.96)';
  rr(ctx, px, py, pw, ph, 16); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, L.W / 2, py + 44);
  ctx.fillStyle = '#dfe8d0';
  ctx.font = '14px sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, L.W / 2, py + 84 + i * 24));
  if (sub) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(sub, L.W / 2, py + ph - 30);
  }
  ctx.textAlign = 'left';
}

export function draw(ctx, world, ui, timeMs) {
  const L = layout(ctx.canvas.width, ctx.canvas.height);
  const s = season(world);
  drawSky(ctx, L, s, timeMs);
  drawFence(ctx, L);
  const hoverBed = ui.pointer.inside ? L.beds.findIndex(b =>
    ui.pointer.x >= b.x && ui.pointer.x <= b.x + b.w && ui.pointer.y >= b.y && ui.pointer.y <= b.y + b.h) : -1;
  world.beds.forEach((b, i) => drawBed(ctx, b, L.beds[i], i === hoverBed, timeMs));
  drawHud(ctx, L, world, s, seasonProgress(world));
  drawPanel(ctx, L, world, ui);
  drawStrip(ctx, L, world.message);
  if (ui.pointer.inside && world.selectedTool === 'can') drawCan(ctx, ui.pointer.x, ui.pointer.y);
  if (ui.phase === 'title') {
    const legend = CROPS.map(c => c.name + ' — ' + c.growthDays + 'd');
    overlay(ctx, L, 'SUNPATCH GARDEN', ['Grow, water and sell your crops.', 'Watch the seasons turn.', ...legend], 'Click to start');
  } else if (ui.phase === 'summary' && world.seasonSummary) {
    overlay(ctx, L, 'Season complete',
      ['Coins earned: ' + world.seasonSummary.earned, 'Harvested: ' + world.seasonSummary.harvested], 'Click to continue');
  }
}
