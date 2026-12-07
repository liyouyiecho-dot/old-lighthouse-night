// 只画画：世界的状态 + 当前屏进来，像素出去。1280x720 逻辑区按窗口缩放居中，
// 边距填底色。手绘风全靠 Canvas 形状：夜色窗景、海浪、雨丝、守夜人的房间、
// 会眨眼摇尾巴的猫、亮起来的油灯和扫过海面的光柱。
import { FIELD, FONT, HOTSPOTS, ITEMS, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const SERIF = '"Noto Serif CJK SC", "Songti SC", serif';
const DIALOGUE_TOP = 556;
const DIALOGUE_H = 92;
const INV_TOP = 648;

/** 确定性的小随机数（星星位置每回都一样，截图才稳定）。 */
function mulberry32(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const stars = [];
  const rnd = mulberry32(20261207);
  for (let i = 0; i < 70; i += 1) stars.push({ x: 96 + rnd() * 330, y: 96 + rnd() * 130, r: 0.6 + rnd() * 1.4, tw: rnd() * 6.28 });

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font = FONT) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function wrapLines(value, maxWidth, size, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    const lines = [];
    let line = '';
    for (const ch of value) {
      if (context.measureText(line + ch).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }

  function rr(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---------- 场景 ----------
  function drawWindow(state) {
    const { x, y, w, h } = { x: 96, y: 96, w: 330, h: 250 };
    // 窗框
    context.fillStyle = PALETTE.woodDark;
    rr(x - 10, y - 10, w + 20, h + 20, 90);
    context.fill();
    context.save();
    rr(x, y, w, h, 80);
    context.clip();
    // 夜空
    const sky = context.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#070b1d');
    sky.addColorStop(1, '#16233f');
    context.fillStyle = sky;
    context.fillRect(x, y, w, h);
    // 星星
    const t = state.elapsed;
    for (const s of stars) {
      context.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + s.tw));
      context.fillStyle = '#dfe8ff';
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // 月亮
    context.fillStyle = '#f5edd2';
    context.beginPath();
    context.arc(378, 132, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9cfa8';
    context.beginPath();
    context.arc(372, 128, 5, 0, Math.PI * 2);
    context.arc(384, 138, 3.5, 0, Math.PI * 2);
    context.fill();
    // 海
    context.fillStyle = PALETTE.sea;
    context.fillRect(x, 238, w, h - 142);
    context.fillStyle = PALETTE.seaLight;
    for (let row = 0; row < 3; row += 1) {
      const wy = 252 + row * 30;
      context.beginPath();
      context.moveTo(x, wy);
      for (let px = 0; px <= w; px += 12) {
        context.lineTo(x + px, wy + Math.sin(px * 0.03 + state.waves * (1.6 + row * 0.5) + row) * 5);
      }
      context.lineTo(x + w, wy + 8);
      context.lineTo(x, wy + 8);
      context.closePath();
      context.fill();
    }
    // 海上的船：灯一闪一闪，离礁石越来越近
    const shipX = 300 - Math.min(120, state.elapsed * 0.4);
    const shipY = 292;
    const blinkOn = Math.floor(state.elapsed * 2) % 2 === 0;
    context.fillStyle = '#3a2a1c';
    context.beginPath();
    context.moveTo(shipX - 34, shipY);
    context.lineTo(shipX + 34, shipY);
    context.lineTo(shipX + 24, shipY + 14);
    context.lineTo(shipX - 24, shipY + 14);
    context.closePath();
    context.fill();
    context.fillStyle = '#2c2118';
    context.fillRect(shipX - 2, shipY - 42, 4, 44);
    context.fillStyle = '#e8dcc0';
    context.beginPath();
    context.moveTo(shipX + 2, shipY - 40);
    context.lineTo(shipX + 26, shipY - 14);
    context.lineTo(shipX + 2, shipY - 14);
    context.closePath();
    context.fill();
    if (blinkOn) {
      context.fillStyle = '#ff5a4d';
      context.beginPath();
      context.arc(shipX, shipY - 46, 4, 0, Math.PI * 2);
      context.fill();
    }
    // 礁石
    context.fillStyle = '#0c1420';
    context.beginPath();
    context.moveTo(400, 346);
    context.lineTo(426, 300);
    context.lineTo(426, 346);
    context.closePath();
    context.fill();
    // 灯亮后：光柱从窗边扫向船
    if (state.flags.lit) {
      context.fillStyle = PALETTE.beam;
      context.beginPath();
      context.moveTo(420, 180);
      context.lineTo(shipX + 10, shipY - 10);
      context.lineTo(shipX + 10, shipY + 26);
      context.lineTo(420, 240);
      context.closePath();
      context.fill();
      context.fillStyle = 'rgba(255, 220, 140, 0.9)';
      context.beginPath();
      context.arc(shipX, shipY - 8, 10, 0, Math.PI * 2);
      context.fill();
    }
    // 雨丝（只下在窗里）
    context.strokeStyle = 'rgba(160, 190, 230, 0.5)';
    context.lineWidth = 1.5;
    context.beginPath();
    for (const drop of state.rain) {
      if (drop.x < x || drop.x > x + w) continue;
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x - 4, drop.y + drop.len);
    }
    context.stroke();
    context.restore();
    // 窗棂
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x + w / 2, y);
    context.lineTo(x + w / 2, y + h);
    context.moveTo(x, y + 150);
    context.lineTo(x + w, y + 150);
    context.stroke();
  }

  function drawRoom(state) {
    // 墙和地板
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 48, FIELD.width, 508);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(0, 48, FIELD.width, 6);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 500, FIELD.width, 56);
    // 地毯
    context.fillStyle = PALETTE.rug;
    context.beginPath();
    context.ellipse(330, 528, 150, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#7a4040';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(330, 528, 120, 16, 0, 0, Math.PI * 2);
    context.stroke();
    // 挂钩 + 大衣
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(600, 100, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#31435c';
    context.beginPath();
    context.moveTo(576, 108);
    context.lineTo(624, 108);
    context.lineTo(636, 286);
    context.lineTo(564, 286);
    context.closePath();
    context.fill();
    context.fillStyle = '#243349';
    context.fillRect(588, 108, 24, 178);
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(600, 200, 5, 0, Math.PI * 2);
    context.fill();
    // 架子 + 油罐
    context.fillStyle = PALETTE.wood;
    context.fillRect(1052, 182, 188, 10);
    if (!state.flags.oil) {
      context.fillStyle = '#8a7a5a';
      rr(1084, 116, 60, 66, 8);
      context.fill();
      context.fillStyle = '#5d4f38';
      context.fillRect(1106, 100, 16, 18);
      context.fillStyle = PALETTE.brassLight;
      context.font = `16px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('油', 1114, 158);
    }
    // 桌子
    context.fillStyle = PALETTE.wood;
    context.fillRect(560, 400, 680, 18);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(580, 418, 18, 138);
    context.fillRect(1202, 418, 18, 138);
    // 抽屉（带铜把手；开了就露出一道缝）
    context.fillStyle = state.flags.drawer ? '#7d5a38' : PALETTE.woodDark;
    context.fillRect(856, 456, 176, 84);
    context.strokeStyle = PALETTE.wood;
    context.lineWidth = 3;
    context.strokeRect(856, 456, 176, 84);
    if (state.flags.drawer) {
      context.fillStyle = '#241a10';
      context.fillRect(866, 466, 156, 10);
    }
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(944, 498, 9, 0, Math.PI * 2);
    context.fill();
    // 日志本
    context.fillStyle = '#7a2e2e';
    rr(596, 420, 96, 44, 4);
    context.fill();
    context.fillStyle = '#e8dcc0';
    context.fillRect(606, 428, 76, 28);
    context.strokeStyle = '#7a2e2e';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(644, 428);
    context.lineTo(644, 456);
    context.stroke();
    // 油灯
    const lampX = 724;
    const lampY = 296;
    context.fillStyle = '#2a2f42';
    context.fillRect(lampX - 34, 400, 68, 12);
    context.fillStyle = PALETTE.brass;
    context.fillRect(lampX - 26, 356, 52, 46);
    context.fillStyle = '#3d3423';
    context.fillRect(lampX - 6, 330, 12, 28);
    if (state.flags.lit) {
      const glow = context.createRadialGradient(lampX, 322, 4, lampX, 322, 90);
      glow.addColorStop(0, 'rgba(255, 202, 95, 0.85)');
      glow.addColorStop(1, 'rgba(255, 202, 95, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(lampX, 322, 90, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.ellipse(lampX, 322, 10, 16, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = '#8a7a5a';
      context.beginPath();
      context.ellipse(lampX, 322, 7, 12, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = 'rgba(200, 220, 255, 0.25)';
    context.beginPath();
    context.ellipse(lampX, 322, 16, 26, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawCat(state) {
    const cx = 328;
    const cy = 500;
    const tailSway = Math.sin(state.elapsed * 1.4) * 10;
    // 尾巴
    context.strokeStyle = PALETTE.cat;
    context.lineWidth = 12;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx + 44, cy + 8);
    context.quadraticCurveTo(cx + 78, cy - 6 + tailSway, cx + 66, cy - 34 + tailSway);
    context.stroke();
    // 身子
    context.fillStyle = PALETTE.cat;
    context.beginPath();
    context.ellipse(cx, cy + 8, 52, 30, 0, 0, Math.PI * 2);
    context.fill();
    // 头 + 耳朵
    context.beginPath();
    context.arc(cx - 38, cy - 18, 26, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(cx - 58, cy - 36);
    context.lineTo(cx - 50, cy - 56);
    context.lineTo(cx - 40, cy - 38);
    context.closePath();
    context.moveTo(cx - 32, cy - 40);
    context.lineTo(cx - 22, cy - 56);
    context.lineTo(cx - 16, cy - 34);
    context.closePath();
    context.fill();
    // 眨眼：每 4 秒闭眼 0.15 秒
    const blink = (state.blink % 4) < 0.15;
    if (blink) {
      context.strokeStyle = PALETTE.catLight;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - 48, cy - 20);
      context.lineTo(cx - 40, cy - 20);
      context.moveTo(cx - 32, cy - 20);
      context.lineTo(cx - 24, cy - 20);
      context.stroke();
    } else {
      context.fillStyle = '#ffd76a';
      context.beginPath();
      context.arc(cx - 44, cy - 20, 4, 0, Math.PI * 2);
      context.arc(cx - 28, cy - 20, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1a1a22';
      context.beginPath();
      context.arc(cx - 44, cy - 20, 1.8, 0, Math.PI * 2);
      context.arc(cx - 28, cy - 20, 1.8, 0, Math.PI * 2);
      context.fill();
    }
    // 胡子
    context.strokeStyle = '#cfc8b8';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(cx - 56, cy - 8);
    context.lineTo(cx - 72, cy - 12);
    context.moveTo(cx - 56, cy - 4);
    context.lineTo(cx - 72, cy - 2);
    context.stroke();
  }

  function drawHotspots(state, hover) {
    const pulse = 0.45 + 0.3 * Math.sin(state.elapsed * 3);
    for (const h of HOTSPOTS) {
      const isHover = hover === h.id;
      context.save();
      context.setLineDash([8, 6]);
      context.strokeStyle = isHover ? PALETTE.brassLight : `rgba(242, 201, 76, ${pulse})`;
      context.lineWidth = isHover ? 3.5 : 2.5;
      rr(h.x, h.y, h.w, h.h, 12);
      context.stroke();
      context.restore();
      // 小圆点 + 名字
      context.fillStyle = isHover ? PALETTE.brassLight : 'rgba(242, 201, 76, 0.9)';
      context.beginPath();
      context.arc(h.x + h.w - 10, h.y + 10, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(11, 14, 26, 0.85)';
      const labelW = h.name.length * 18 + 18;
      rr(h.x + 6, h.y + h.h - 28, labelW, 24, 6);
      context.fill();
      text(h.name, h.x + 6 + labelW / 2, h.y + h.h - 11, 16, '#f2ead8', 'center');
    }
  }

  function drawItemIcon(id, x, y, size) {
    context.save();
    context.translate(x, y);
    const s = size / 48;
    context.scale(s, s);
    if (id === 'matches') {
      context.fillStyle = '#a03a2e';
      context.fillRect(6, 14, 36, 22);
      context.fillStyle = '#e8dcc0';
      context.fillRect(6, 14, 36, 8);
      context.strokeStyle = '#d9a441';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(12, 40);
      context.lineTo(30, 40);
      context.moveTo(20, 44);
      context.lineTo(38, 44);
      context.stroke();
      context.fillStyle = '#e5534b';
      context.beginPath();
      context.arc(14, 38, 3, 0, Math.PI * 2);
      context.arc(32, 38, 3, 0, Math.PI * 2);
      context.fill();
    } else if (id === 'logbook') {
      context.fillStyle = '#7a2e2e';
      context.fillRect(8, 8, 32, 34);
      context.fillStyle = '#e8dcc0';
      context.fillRect(14, 8, 26, 34);
      context.strokeStyle = '#7a2e2e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(22, 12);
      context.lineTo(22, 38);
      context.moveTo(27, 18);
      context.lineTo(36, 18);
      context.moveTo(27, 25);
      context.lineTo(36, 25);
      context.moveTo(27, 32);
      context.lineTo(34, 32);
      context.stroke();
    } else if (id === 'key') {
      context.strokeStyle = PALETTE.brassLight;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(16, 18, 9, 0, Math.PI * 2);
      context.moveTo(24, 24);
      context.lineTo(40, 40);
      context.moveTo(34, 34);
      context.lineTo(40, 28);
      context.moveTo(38, 38);
      context.lineTo(44, 32);
      context.stroke();
    } else if (id === 'oil') {
      context.fillStyle = '#8a7a5a';
      rr(12, 12, 26, 28, 6);
      context.fill();
      context.fillStyle = '#5d4f38';
      context.fillRect(20, 4, 10, 10);
      context.fillStyle = PALETTE.brassLight;
      context.font = `15px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('油', 25, 34);
    } else if (id === 'lens') {
      context.strokeStyle = PALETTE.brassLight;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(24, 22, 14, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = 'rgba(160, 210, 240, 0.55)';
      context.beginPath();
      context.arc(24, 22, 11, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#ffffff';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(18, 16);
      context.lineTo(24, 22);
      context.moveTo(28, 14);
      context.lineTo(32, 20);
      context.stroke();
    }
    context.restore();
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 48);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 48, FIELD.width, 2);
    text('旧灯塔之夜', 24, 33, 24, PALETTE.text, 'left', SERIF);
    const left = Math.max(0, Math.ceil(state.storm));
    const mm = Math.floor(left / 60);
    const ss = String(left % 60).padStart(2, '0');
    const timerText = state.flags.lit ? '灯亮了' : `船还能撑 ${mm}:${ss}`;
    text(timerText, FIELD.width - 24, 33, 24, state.flags.lit ? PALETTE.accent : left <= 60 ? PALETTE.danger : PALETTE.text, 'right');
    if (!state.flags.lit && left <= 60) {
      context.fillStyle = Math.floor(state.elapsed * 2) % 2 === 0 ? PALETTE.danger : 'transparent';
      context.beginPath();
      context.arc(FIELD.width - 24 - context.measureText(timerText).width - 18, 24, 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawDialogue(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, DIALOGUE_TOP, FIELD.width, DIALOGUE_H);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, DIALOGUE_TOP, FIELD.width, 2);
    context.fillRect(0, DIALOGUE_TOP + DIALOGUE_H - 2, FIELD.width, 2);
    text(state.dialogue.speaker, 28, DIALOGUE_TOP + 30, 20, PALETTE.accent, 'left', SERIF);
    const lines = wrapLines(state.dialogue.text, FIELD.width - 56, 21, SERIF);
    for (let i = 0; i < Math.min(lines.length, 2); i += 1) {
      text(lines[i], 28, DIALOGUE_TOP + 60 + i * 26, 21, PALETTE.text, 'left', SERIF);
    }
  }

  function drawInventory(state) {
    context.fillStyle = '#10131f';
    context.fillRect(0, INV_TOP, FIELD.width, FIELD.height - INV_TOP);
    text('物品', 24, INV_TOP + 46, 20, PALETTE.muted, 'left');
    state.inventory.forEach((id, index) => {
      const x = 96 + index * 76;
      const y = INV_TOP + 4;
      const selected = state.selected === id;
      context.fillStyle = selected ? '#3a3423' : PALETTE.panel;
      rr(x, y, 64, 64, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.brassLight : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 2;
      rr(x, y, 64, 64, 8);
      context.stroke();
      drawItemIcon(id, x + 8, y + 6, 48);
    });
    text('点击物品查看，点击场景里的东西调查 · P 暂停', 560, INV_TOP + 46, 18, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(7, 10, 20, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 640;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    rr(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    rr(x, y, width, height, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 74, 44, PALETTE.text, 'center', SERIF);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 128 + i * 36, 22, PALETTE.muted, 'center', SERIF);
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.accent, 'center');
  }

  function drawScene(state, hover) {
    drawRoom(state);
    drawWindow(state);
    drawCat(state);
    drawHotspots(state, hover);
  }

  /** 一帧：场景 + 顶栏 + 对话 + 物品栏，再按屏叠面板。 */
  function draw(state, screen, best, hover = null) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawScene(state, hover);
    drawTopBar(state);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('旧灯塔之夜', ['暴风雨之夜，灯塔的灯灭了。', '海上的船还在等光——点亮它。'], '点击任意处开始 · 鼠标点一点，键盘 P 暂停');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('暂停', ['风雨还在窗外等你。'], '按 P 继续');
    } else if (screen === SCREEN_WIN) {
      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60);
      drawPanel('船得救了！', [`用时 ${mins} 分 ${secs} 秒，集齐 ${state.inventory.length} 件物品。`, best > 0 ? `最快纪录 ${Math.floor(best / 60)} 分 ${Math.floor(best % 60)} 秒。` : ''], '点击任意处再玩一次');
    } else if (screen === SCREEN_LOSE) {
      drawPanel('船撞上了礁石……', ['灯光消失在雨里。', '再试一次，动作快一点。'], '点击任意处再玩一次');
    }
  }

  /** 屏幕像素 → 逻辑区坐标（给点击用）。 */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
