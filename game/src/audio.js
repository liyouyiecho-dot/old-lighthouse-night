// 合成音效：WebAudio 现场合成，不加载任何音频文件。第一次交互时才建
// AudioContext（浏览器不许没交互就出声）；没有音频设备就悄悄跳过。
let ctx = null;
let muted = false;

function ensure() {
  if (ctx !== null) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (ac === null || muted) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + dur + 0.02);
  } catch {
    // 没声就没声，游戏照常玩。
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function playClick() {
  tone(620, 0, 0.06, 'triangle', 0.06);
}

export function playPickup() {
  tone(660, 0, 0.09, 'sine', 0.1);
  tone(990, 0.08, 0.12, 'sine', 0.1);
}

export function playLight() {
  tone(523, 0, 0.12, 'sine', 0.1);
  tone(659, 0.1, 0.12, 'sine', 0.1);
  tone(784, 0.2, 0.2, 'sine', 0.12);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.22, 'sine', 0.11));
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.26, 'triangle', 0.1));
}
