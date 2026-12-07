// 启动和主循环：每帧读输入，世界按 1/60 秒固定步前进，渲染器画出当下。
// 屏幕有五张：标题、游玩、暂停、胜利、失败。点击走热点逻辑；数字键 1-5 选物品；
// P 暂停，M 静音。?seed=N 固定随机数；?storm=N 改暴风雨秒数（只为测试失败结局）；
// ?shot=start|play|light|end（配 &seed=N）直接摆好那个场景，画两遍后立起
// window.__shotReady，等截图。
import { BEST_KEY, STEP, STORM_SECONDS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LIGHT, EVENT_LOSE, EVENT_PICKUP, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { playClick, playLight, playLose, playPickup, playWin, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

/** 一帧最多补的时长；更长的卡顿（切走的标签页）直接丢掉，不重播。 */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const stormParam = Number.parseInt(params.get('storm') ?? '', 10);
const stormSeconds = Number.isInteger(stormParam) && stormParam > 0 ? stormParam : STORM_SECONDS;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), stormSeconds);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // 存不下也不要紧：纪录只限这一次访问。
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // 屏幕阅读器（以及任何读页面文字的人）能听到屏的切换和每次互动。
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('开始了。暴风雨之夜，灯塔的灯灭了。');
  }

  function finish(win) {
    screen = win ? SCREEN_WIN : SCREEN_LOSE;
    if (win) {
      const used = Math.floor(world.state.elapsed);
      if (best === 0 || used < best) {
        best = used;
        saveBest(best);
      }
      announce(`船得救了。用时 ${used} 秒。`);
    } else {
      announce('船撞上了礁石。');
    }
  }

  function handleClick() {
    const point = input.takeClick();
    if (point === null) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.clickAt(point.x, point.y);
    if (events & EVENT_PICKUP) playPickup();
    else if (events & EVENT_LIGHT) playLight();
    else if (events & EVENT_WIN) playWin();
    else if (events & EVENT_LOSE) playLose();
    else playClick();
    announce(`${world.state.dialogue.speaker}：${world.state.dialogue.text}`);
    if (events & EVENT_WIN) finish(true);
    else if (events & EVENT_LOSE) finish(false);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) handleClick();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('暂停了。');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('继续。');
    }
    // 数字键 1-5：选物品栏里的物品看说明（M 静音另有单独的监听）。
    for (let slot = 0; slot < 5; slot += 1) {
      if (actions & (1 << (4 + slot))) {
        const id = world.state.inventory[slot];
        if (id !== undefined && screen === SCREEN_PLAY) {
          world.state.selected = id;
          announce(`选中了 ${id}。`);
        }
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (events & EVENT_LOSE) {
      playLose();
      finish(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hoverPoint = input.hoverPoint();
    let hoverId = null;
    if (hoverPoint !== null && screen === SCREEN_PLAY) {
      const hot = world.hotspotAt(hoverPoint.x, hoverPoint.y);
      if (hot !== null) hoverId = hot.id;
    }
    renderer.draw(world.state, screen, best, hoverId);
  }

  // 切走标签页就暂停，免得暴风雨在看不见的时候耗光。
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('暂停了。');
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) {
      const muted = toggleMute();
      announce(muted ? '静音了。' : '有声音了。');
    }
  });

  announce('旧灯塔之夜。点击任意处开始。');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
