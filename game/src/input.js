// 键盘和鼠标输入。一次性的按键（开始、暂停）和点击排队成标志位，由主循环一次取走，
// 所以夹在两帧之间的操作既不会丢也不会算两次；鼠标位置一直跟着，渲染器拿它画悬停。
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SLOT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);

export function createInput(target, toLogical) {
  let actions = 0;
  let click = null;
  let hover = null;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SLOT_KEYS.has(event.code)) {
      if (!event.repeat) actions |= (1 << (4 + Number(event.code.slice(5)) - 1));
    } else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    hover = null;
  });
  target.addEventListener('pointermove', (event) => {
    hover = toLogical(event.clientX, event.clientY);
  });
  target.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    click = point;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** 上次点击的逻辑区坐标（取一次就清掉）。 */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** 当前鼠标悬停的逻辑区坐标（没有就 null）。 */
    hoverPoint() {
      return hover;
    },
    /** 自上次取走后的一次性操作位标志。 */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
