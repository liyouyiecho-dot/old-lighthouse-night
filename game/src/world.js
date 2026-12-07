// 《旧灯塔之夜》的规则和状态，不画画也不碰浏览器：
// 热点点击、物品收集、谜题链（大衣里的铜钥匙 → 开抽屉拿透镜 → 油罐加油 → 油灯装透镜点火 → 窗边发信号）、
// 暴风雨倒计时、对话台词、胜负。step() 每固定步推进动画和计时；clickAt(x, y) 处理一次点击，
// 返回发生了什么的位标志，调用方据此配音效和播报。Nothing here allocates after createWorld returns.
import { FIELD, HOTSPOTS, ITEMS, START_ITEMS, STORM_SECONDS } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_DIALOGUE = 2;
export const EVENT_WIN = 4;
export const EVENT_LOSE = 8;
export const EVENT_LIGHT = 16;

const CAT_HINTS = [
  '猫咪：“喵~ 先去翻翻那件大衣。”',
  '猫咪：“喵~ 抽屉锁着呢，钥匙在哪呢？”',
  '猫咪：“喵~ 灯要油也要透镜，缺一不可。”',
  '猫咪：“喵~ 灯亮了就去窗边，船在等光！”',
];

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createWorld(random, stormSeconds = STORM_SECONDS) {
  const state = {
    inventory: [],
    selected: null,
    flags: { key: false, drawer: false, lens: false, oil: false, poured: false, fitted: false, lit: false, signaled: false },
    dialogue: { speaker: '守夜人', text: '暴风雨之夜，灯塔的灯灭了……海上的船还在等光。' },
    storm: stormSeconds,
    elapsed: 0,
    won: false,
    lost: false,
    catHint: 0,
    rain: [],
    waves: 0,
    blink: 0,
  };
  for (let i = 0; i < 90; i += 1) {
    state.rain.push({ x: random() * FIELD.width, y: random() * 400, speed: 420 + random() * 260, len: 14 + random() * 14 });
  }

  function reset() {
    state.inventory = [...START_ITEMS];
    state.selected = null;
    state.flags = { key: false, drawer: false, lens: false, oil: false, poured: false, fitted: false, lit: false, signaled: false };
    state.dialogue = { speaker: '守夜人', text: '暴风雨之夜，灯塔的灯灭了……海上的船还在等光。' };
    state.storm = stormSeconds;
    state.elapsed = 0;
    state.won = false;
    state.lost = false;
    state.catHint = 0;
    state.waves = 0;
    state.blink = 0;
  }

  function say(speaker, text) {
    state.dialogue = { speaker, text };
  }

  function give(itemId) {
    if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
  }

  function has(itemId) {
    return state.inventory.includes(itemId);
  }

  function hotspotAt(x, y) {
    for (const h of HOTSPOTS) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function inventorySlotAt(x, y) {
    if (y < 652 || y > 712) return null;
    const slot = Math.floor((x - 24) / 76);
    if (slot < 0 || slot >= state.inventory.length) return null;
    return state.inventory[slot];
  }

  /** 点一次场景：返回位标志。点击物品栏是选物品看说明；点击热点按谜题链推进。 */
  function clickAt(x, y) {
    if (state.won || state.lost) return 0;
    const slot = inventorySlotAt(x, y);
    if (slot !== null) {
      state.selected = slot;
      say('守夜人', `${ITEMS[slot].name}：${ITEMS[slot].desc}`);
      return EVENT_DIALOGUE;
    }
    const hot = hotspotAt(x, y);
    if (hot === null) {
      state.selected = null;
      return 0;
    }
    return clickHotspot(hot.id);
  }

  function clickHotspot(id) {
    const f = state.flags;
    switch (id) {
      case 'coat': {
        if (f.key) { say('守夜人', '大衣口袋已经翻过了，什么都不剩了。'); return EVENT_DIALOGUE; }
        f.key = true;
        give('key');
        say('守夜人', '大衣口袋里有把发绿的铜钥匙！抽屉的锁大概就是它开的。');
        return EVENT_PICKUP;
      }
      case 'drawer': {
        if (f.lens) { say('守夜人', '抽屉开着，里面空了。'); return EVENT_DIALOGUE; }
        if (!f.key) { say('守夜人', '抽屉锁着。钥匙会在哪呢？大衣口袋还没翻过。'); return EVENT_DIALOGUE; }
        f.drawer = true;
        f.lens = true;
        give('lens');
        say('守夜人', '铜钥匙转开了锁！抽屉里躺着一枚透镜，磨得发亮。');
        return EVENT_PICKUP;
      }
      case 'oil': {
        if (f.oil) { say('守夜人', '油罐已经空了。'); return EVENT_DIALOGUE; }
        f.oil = true;
        give('oil');
        say('守夜人', '拿起架子上的油罐，沉甸甸的，够灯烧一整夜。');
        return EVENT_PICKUP;
      }
      case 'logbook': {
        say('航海日志', '“灯要油，也要透镜。油在架子上，透镜锁在抽屉里。——前任守夜人”');
        return EVENT_DIALOGUE;
      }
      case 'cat': {
        const hint = CAT_HINTS[f.lit ? 3 : f.poured && f.fitted ? 3 : f.lens ? 2 : f.key ? 1 : 0];
        state.catHint = (state.catHint + 1) % CAT_HINTS.length;
        say('猫咪', hint.replace('猫咪：', '').replace('猫咪:', ''));
        // 说话者固定为猫咪：把前缀统一成猫咪
        state.dialogue = { speaker: '猫咪', text: hint.replace(/^猫咪[：:]\s*/, '') };
        return EVENT_DIALOGUE;
      }
      case 'lamp': {
        if (f.lit) { say('守夜人', '灯亮着呢，光正扫过海面。快去窗边给船发信号！'); return EVENT_DIALOGUE; }
        if (!f.poured) {
          if (!f.oil) { say('守夜人', '灯是空的，得先从架子上拿灯油倒进去。'); return EVENT_DIALOGUE; }
          f.poured = true;
          say('守夜人', '灯油倒进去了，灯芯浸得透透的。还差一枚透镜。');
          return EVENT_DIALOGUE;
        }
        if (!f.fitted) {
          if (!f.lens) { say('守夜人', '少了透镜，光聚不起来。透镜锁在抽屉里。'); return EVENT_DIALOGUE; }
          f.fitted = true;
          say('守夜人', '透镜装好了！划根火柴，就能把光送出去。');
          return EVENT_DIALOGUE;
        }
        f.lit = true;
        say('守夜人', '火柴划亮——灯塔亮了！一道光柱劈开雨夜，扫向海面！');
        return EVENT_LIGHT;
      }
      case 'window': {
        if (f.lit) {
          f.signaled = true;
          state.won = true;
          say('水手', '“我们看到光了！船调头了——谢谢你，守夜人！”');
          return EVENT_WIN;
        }
        say('水手', '“救命！灯塔的灯灭了，船快撞上礁石了！”');
        return EVENT_DIALOGUE;
      }
      default:
        return 0;
    }
  }

  /** 一固定步：雨、海浪、猫眨眼、暴风雨倒计时。灯亮后倒计时停住。 */
  function step(dt) {
    state.elapsed += dt;
    state.waves += dt;
    state.blink += dt;
    for (const drop of state.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.25 * dt;
      if (drop.y > 400) { drop.y = -20; drop.x = random() * FIELD.width; }
    }
    if (!state.flags.lit && !state.won && !state.lost) {
      state.storm -= dt;
      if (state.storm <= 0) {
        state.storm = 0;
        state.lost = true;
        say('守夜人', '太晚了……船撞上了礁石，灯光消失在雨里。');
        return EVENT_LOSE;
      }
    }
    return 0;
  }

  reset();
  return { state, reset, step, clickAt, clickHotspot, hotspotAt, inventorySlotAt, fmtTime };
}
