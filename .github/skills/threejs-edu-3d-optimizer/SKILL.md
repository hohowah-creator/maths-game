---
name: threejs-edu-3d-optimizer
description: Three.js 3D 群島地圖、Boss 戰鬥舞台與裝備展示台的程式化建模與學校平板效能優化規範。
---

# Three.js 3D 場景與平板效能優化規範

1. **程式化幾何建模（零外部模型依賴）**：
   - 除非專案目錄已明確存在對應 `.glb` 檔案，否則一律使用 Three.js 程式化 Low-Poly 幾何體組合（`THREE.Group`、基礎幾何體與標準／發光材質）建構群島、Boss 與裝備，避免載入外部模型出現 `404` 錯誤。

2. **WebGL Context 與記憶體管理**：
   - 瀏覽器對同時存在的 `WebGLRenderer` 上限約為 8–16 個。在商店或裝備庫展示多件裝備時，嚴禁為每張卡片建立獨立的 `WebGLRenderer`，必須改用單一共享渲染器搭配 `setScissor` / `setViewport` 多視口渲染，或點擊預覽主展台。
   - 當玩家切換分頁或離開 3D 場景時，必須呼叫 `cancelAnimationFrame` 停止動畫迴圈，並對不再使用的 Geometry 與 Material 執行 `.dispose()`，防止學校平板發熱或記憶體洩漏。

3. **視角限制與降級保護**：
   - 地圖 `OrbitControls` 必須限制 `minPolarAngle`、`maxPolarAngle`、`minDistance` 與 `maxDistance`，防止視角穿入海底。
   - 若裝置不支援 WebGL，必須自動平滑降級回原本的 2D 介面而不報錯。
