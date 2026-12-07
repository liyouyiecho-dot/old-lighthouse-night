// 《旧灯塔之夜》：所有调数值和文案都在这里。逻辑区域固定 1280x720，
// 渲染器按窗口缩放，所以没有任何规则依赖屏幕尺寸。
export const FIELD = { width: 1280, height: 720 };

/** 固定步长（秒）：每秒 60 步，与显示刷新率无关。 */
export const STEP = 1 / 60;

/** 暴风雨给船留的时间（秒）：灯亮之前耗尽，船就撞上礁石。 */
export const STORM_SECONDS = 300;

/** 物品栏起始物品：守夜人随身带着火柴和航海日志。 */
export const START_ITEMS = ['matches', 'logbook'];

export const ITEMS = {
  matches: { name: '火柴', desc: '一盒受潮的火柴，还能划着。' },
  logbook: { name: '航海日志', desc: '前任守夜人的手记：灯要油，也要透镜。' },
  key: { name: '铜钥匙', desc: '一把发绿的铜钥匙，大衣口袋里翻出来的。' },
  oil: { name: '灯油', desc: '一小罐灯油，够灯烧一整夜。' },
  lens: { name: '透镜', desc: '一枚磨得发亮的透镜，灯的光就靠它聚起来。' },
};

/** 热点：逻辑区里的矩形 + 名字。渲染时画成虚线金框 + 标签。 */
export const HOTSPOTS = [
  { id: 'coat', name: '大衣', x: 552, y: 96, w: 96, h: 190 },
  { id: 'window', name: '窗外', x: 96, y: 96, w: 330, h: 250 },
  { id: 'cat', name: '猫咪', x: 268, y: 452, w: 120, h: 92 },
  { id: 'lamp', name: '油灯', x: 676, y: 296, w: 96, h: 116 },
  { id: 'logbook', name: '日志本', x: 596, y: 420, w: 96, h: 44 },
  { id: 'drawer', name: '抽屉', x: 856, y: 456, w: 176, h: 84 },
  { id: 'oil', name: '油罐', x: 1072, y: 92, w: 84, h: 92 },
];

export const PALETTE = {
  backdrop: '#0b0e1a',
  wall: '#232838',
  wallDark: '#1a1e2c',
  floor: '#2c2118',
  rug: '#5a2e2e',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  brass: '#d9a441',
  brassLight: '#f2c94c',
  glass: '#0e1a2e',
  sea: '#12283f',
  seaLight: '#1d4258',
  foam: '#9fd8e8',
  sky: '#0a0f22',
  rain: '#8fa8c8',
  lampGlow: '#ffca5f',
  beam: 'rgba(255, 214, 120, 0.55)',
  panel: '#171b28',
  panelEdge: '#3a4157',
  text: '#f2ead8',
  muted: '#9aa3b8',
  accent: '#f2c94c',
  danger: '#e5534b',
  cat: '#3d3a4a',
  catLight: '#6b6580',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** 最快通关时间存在这里（只限本浏览器）。 */
export const BEST_KEY = 'old-lighthouse.best';
