---
name: game-hud-layering-ui
description: 3D/2D 混合遊戲場景的 HUD 覆蓋層、點擊穿透與 Z-Index 層級架構規範。在撰寫 CSS 佈局、浮動面板或彈窗時使用。
---

# 遊戲 HUD 與彈窗層級架構規範

1. **3D 畫布點擊穿透保護**：
   - 疊加在 3D 場景（如群島地圖、Boss 舞台）上方的全螢幕 HUD 外層容器，必須設定 `pointer-events: none`，僅在實際可互動的子元素（按鈕、狀態列、資訊卡）上設定 `pointer-events: auto`，避免透明遮罩阻擋滑鼠拖曳與 Raycaster 點擊。

2. **統一 Z-Index 層級階梯**：
   - 嚴禁隨意使用 `z-index: 9999` 等魔術數字，全專案必須遵循統一層級：
     - `z-index: 0`：主背景與 3D WebGL 畫布
     - `z-index: 10`：常駐遊戲 HUD（血條、金幣、導航列、返回鍵）
     - `z-index: 20`：浮動資訊卡與 Tooltip（如島嶼懸停預覽）
     - `z-index: 50`：模態彈窗（`#reset-modal`、`#twsps-ol-modal`、戰報結算）
     - `z-index: 100`：頂層成就通知（Toast）與系統警示
