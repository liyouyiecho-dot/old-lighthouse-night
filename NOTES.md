# 旧灯塔之夜 — 点击冒险游戏开发记录

比赛：best-point-and-click-game-20261206-2000，$100 奖池（冠军 $20，前 50 名分钱），免报名费。
开门：2026-12-07 04:00 CST；截止：2026-12-08 04:00 CST。
本会话在开门后新开（2026-12-07 11:42 CST），代码全部本会话新写，未打开、未复制 ~/workspace/makefun-pirate/ 与 ~/workspace/makefun-tycoon/ 的任何文件。

## 玩法一句话
暴风雨夜里当灯塔守夜人，点场景找东西解谜：大衣里翻铜钥匙 → 开抽屉拿透镜 → 架子上取灯油 → 油灯加油、装透镜、划火柴点亮 → 去窗边给船发信号；300 秒暴风雨倒计时耗尽船就撞礁石。

## 谜题链与系统
- 热点 7 个：大衣、窗外、猫咪、油灯、日志本、抽屉、油罐（虚线金框 + 名字标签，悬停高亮）
- 物品栏起始：火柴、航海日志；可收集：铜钥匙、灯油、透镜；点物品看说明，数字键 1-5 选物品
- 对话栏：守夜人 / 猫咪（按进度给提示）/ 水手 / 航海日志，中文台词
- 倒计时：船还能撑 5:00，灯亮后停住；超时 → 失败结局；胜利屏记用时与最快纪录（localStorage）
- 画面：Canvas 手绘夜色窗景（星星、月亮、海浪、雨丝、闪烁的船灯、礁石）、房间（桌、抽屉、油灯、油罐、大衣）、会眨眼摇尾巴的猫；灯亮后光柱扫向海面
- 音效：WebAudio 合成（点击、拾取、点灯、胜利、失败），M 静音；P 暂停

## 本地验证（2026-12-07 约 11:47）
- `MAKEFUN_OUTPUT_DIR=/tmp/pc-out node main.ts`：exit 0，无拒绝项，dossier.json 401,818 字节
- 4 张截图各 52–74 KiB（< 256 KiB 上限），1280×720 JPEG，全部真实渲染
- game/ 无外部请求（唯一出现 `http://www.w3.org/2000/svg` 的地方是内联 favicon 的 SVG 命名空间字符串，不产生请求；dossier 检查通过）
- vendor/makefun-game.ts 与 kit 逐字节一致；main.ts / serve.ts 未动
- 实机浏览器（Playwright Chromium headless shell）验证：标题 → 游玩 → 点灯 → 胜利全通，状态文案正常；`?storm=8` 8 秒耗尽 → 失败屏正常；三次运行均 0 报错
- 截图四要素（逐张目视确认）：手绘场景加角色、三个以上可点热点、至少一句对话台词、带两件以上物品的物品栏，四张全齐

## 截图
1-start：标题盖在场景上；2-play：拿到钥匙、透镜、油的中局；3-light：灯亮光柱扫海；4-end：胜利屏（用时 2 分 31 秒）

## 还剩的步骤（须用户点头）
1. 在 GitHub 建公开仓库 `liyouyiecho-dot` 下，推本目录全部内容（含 game/、main.ts、serve.ts、shots.json、screenshots/、vendor/、LICENSE；README 带 make.fun 徽章按提交检查补）
2. 本比赛免报名费，不用付钱
3. 按 kit 流程提交（截止 2026-12-08 04:00 CST）

## 恢复本地试玩
cd ~/workspace/makefun-pointclick/work && node serve.ts --port 8080
浏览器打开 http://127.0.0.1:8080/ ；截图与互动测试用 ~/workspace/makefun-pointclick/tools/shot.mjs（node shot.mjs shots|play|lose）
