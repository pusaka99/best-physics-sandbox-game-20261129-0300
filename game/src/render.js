// Everything the player sees: the yard, the bodies, the build toolbar on the left and the
// score bar on top. One canvas, no images, no fonts to load: every glyph is drawn text and
// every shape is a path, so a screenshot is exactly what a player sees.

import { FIELD, FONT, PALETTE, PRESETS, TOOLS } from './config.js';

/** The toolbar's buttons, in the order config.js lists the tools: shared with input.js. */
export function toolbarButtons() {
  const buttons = [];
  const x = 10;
  const w = FIELD.toolbarW - 20;
  const h = 48;
  let y = 72;
  for (const tool of TOOLS) {
    buttons.push({ id: tool.id, key: tool.key, label: tool.label, hint: tool.hint, x, y, w, h });
    y += h + 6;
  }
  return buttons;
}

/** The preset buttons along the bottom of the toolbar. */
export function presetButtons() {
  const buttons = [];
  const x = 10;
  const w = FIELD.toolbarW - 20;
  const h = 34;
  let y = 524;
  for (const preset of PRESETS) {
    buttons.push({ id: preset.id, key: preset.key, label: preset.label, x, y, w, h });
    y += h + 6;
  }
  return buttons;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function materialColor(material) {
  switch (material) {
    case 'wood':
      return PALETTE.wood;
    case 'metal':
      return PALETTE.metal;
    case 'rubber':
      return PALETTE.rubber;
    case 'glass':
      return PALETTE.glass;
    case 'heavy':
      return PALETTE.heavy;
    default:
      return PALETTE.ball;
  }
}

function drawBall(ctx, body) {
  const p = body.particles[0];
  const color = body.kind === 'ball' && body.material === 'ball'
    ? [PALETTE.ball, PALETTE.ball2, PALETTE.ball3][Math.abs(Math.round(p.x + p.y)) % 3]
    : materialColor(body.material);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();
  // A small highlight, so a ball reads as round even when it is still.
  ctx.beginPath();
  ctx.arc(p.x - p.radius * 0.3, p.y - p.radius * 0.35, p.radius * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
}

function drawBox(ctx, body) {
  const pts = body.particles;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = materialColor(body.material);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.stroke();
  // Cross planks: a crate reads as a crate, not a coloured square.
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.stroke();
}

function drawPlank(ctx, body) {
  const [a, b] = body.particles;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.strokeStyle = materialColor(body.material);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.stroke();
}

function drawChain(ctx, body) {
  const pts = body.particles;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.chain;
  ctx.stroke();
  const end = pts[pts.length - 1];
  if (body.kind === 'wrecker') {
    ctx.beginPath();
    ctx.arc(end.x, end.y, end.radius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.heavy;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.heavyDark;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(end.x - end.radius * 0.3, end.y - end.radius * 0.35, end.radius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.metal;
    ctx.fill();
  }
}

function drawBody(ctx, body) {
  if (body.kind === 'ball') drawBall(ctx, body);
  else if (body.kind === 'box') drawBox(ctx, body);
  else if (body.kind === 'plank') drawPlank(ctx, body);
  else drawChain(ctx, body);
}

function drawToolbar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.toolbarW, FIELD.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(FIELD.toolbarW - 2, 0, 2, FIELD.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('BUILD', 12, 30);
  ctx.font = `400 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('pick a tool, click', 12, 50);
  ctx.fillText('the yard to use it', 12, 66 - 4);
  for (const b of toolbarButtons()) {
    const selected = world.tool === b.id;
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = selected ? PALETTE.selected : '#2c3345';
    ctx.fill();
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.strokeStyle = selected ? '#fff2c0' : PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = selected ? '#1a1d26' : PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`${b.key}  ${b.label}`, b.x + 10, b.y + 22);
    ctx.fillStyle = selected ? '#3a3320' : PALETTE.muted;
    ctx.font = `400 11px ${FONT}`;
    ctx.fillText(b.hint, b.x + 10, b.y + 40);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('PRESETS', 12, 516);
  for (const b of presetButtons()) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fillStyle = '#2c3345';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`${b.key}  ${b.label}`, b.x + 10, b.y + 22);
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(13,19,32,0.82)';
  ctx.fillRect(FIELD.toolbarW, 0, FIELD.width - FIELD.toolbarW, 44);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('TUMBLEYARD', FIELD.toolbarW + 16, 30);
  ctx.font = `400 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('a physics sandbox — build it, break it', FIELD.toolbarW + 190, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`TOPPLE ${world.score}`, FIELD.width - 16, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.fillText(`best ${world.best}   gravity ${world.gravityName}${world.wind !== 0 ? `   wind ${world.wind > 0 ? '→' : '←'} ${Math.abs(world.wind)}` : ''}`, FIELD.width - 170, 29);
  ctx.textAlign = 'left';
}

/** The whole frame: sky, scenery, bodies, toolbar, top bar, and the help line. */
export function draw(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.backdropTop);
  sky.addColorStop(1, PALETTE.backdropBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint yard grid, so motion reads at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = FIELD.toolbarW + 80; x < FIELD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 80; y < FIELD.height; y += 80) {
    ctx.moveTo(FIELD.toolbarW, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
  // Static scenery: floor, walls, ramp, platform.
  for (const seg of world.segments) {
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    const isFloor = seg.y1 === seg.y2 && seg.y1 === FIELD.groundY;
    ctx.lineWidth = isFloor ? 10 : 8;
    ctx.strokeStyle = isFloor ? PALETTE.groundTop : PALETTE.ground;
    ctx.stroke();
  }
  // The platform's legs, so it reads as a perch rather than a floating bar.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(990, 560, 10, FIELD.groundY - 560);
  ctx.fillRect(1200, 560, 10, FIELD.groundY - 560);
  for (const body of world.bodies) drawBody(ctx, body);
  drawToolbar(ctx, world);
  drawTopBar(ctx, world);
  // Help line along the bottom of the yard.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Drag parts with Grab (1)  •  Space pause  •  G gravity  •  C clear  •  T tower  •  B bridge  •  W wrecker  •  R rain', FIELD.toolbarW + 16, FIELD.height - 12);
  if (world.paused) {
    ctx.fillStyle = 'rgba(13,19,32,0.6)';
    ctx.fillRect(FIELD.toolbarW, 44, FIELD.width - FIELD.toolbarW, FIELD.height - 44);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press Space', (FIELD.toolbarW + FIELD.width) / 2, FIELD.height / 2);
    ctx.textAlign = 'left';
  }
  if (world.message && world.time < world.messageUntil) {
    ctx.fillStyle = 'rgba(13,19,32,0.85)';
    const w = ctx.measureText(world.message).width + 28;
    roundRect(ctx, (FIELD.toolbarW + FIELD.width) / 2 - w / 2, 56, w, 34, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(world.message, (FIELD.toolbarW + FIELD.width) / 2, 79);
    ctx.textAlign = 'left';
  }
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
