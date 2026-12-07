// ?shot=start|play|light|end 背后的截图场景。每个场景都按真实规则走：
// 从新世界出发，用脚本点真实的热点（和玩家点的同一批坐标），再往前跑几步，
// 所以画面就是一段真实对局的样子，同一个 seed 永远同一帧。
import { HOTSPOTS, STEP } from './config.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function centre(id) {
  const h = HOTSPOTS.find((item) => item.id === id);
  return { x: h.x + h.w / 2, y: h.y + h.h / 2 };
}

function click(world, id) {
  const p = centre(id);
  world.clickAt(p.x, p.y);
}

function runSeconds(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

/** 灯亮之前的全部谜题链：大衣钥匙 → 抽屉透镜 → 油罐 → 加油 → 装透镜 → 点火。 */
function solveToLit(world) {
  click(world, 'coat');
  click(world, 'drawer');
  click(world, 'oil');
  click(world, 'lamp');
  click(world, 'lamp');
  click(world, 'lamp');
}

/**
 * 把 world 摆成指定场景，返回要画的屏和最快纪录。
 * start：标题盖在场景上；play：拿到钥匙和油的中局；light：灯刚亮、光柱扫海；
 * end：发信号、船得救的胜利屏；其他名字一律当 start。
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    click(world, 'coat');
    click(world, 'drawer');
    click(world, 'oil');
    runSeconds(world, 8);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'light') {
    solveToLit(world);
    runSeconds(world, 1.5);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // 先让暴风雨走 150 秒，再解谜：胜利屏上的用时才像一局真的对局。
    runSeconds(world, 150);
    solveToLit(world);
    click(world, 'window');
    runSeconds(world, 1.5);
    return { screen: world.state.won ? SCREEN_WIN : SCREEN_LOSE, best: 0 };
  }
  runSeconds(world, 5);
  return { screen: SCREEN_TITLE, best: 0 };
}
