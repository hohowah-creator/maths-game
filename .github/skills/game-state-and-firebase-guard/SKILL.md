---
name: game-state-and-firebase-guard
description: 遊戲狀態（state.js）、Firebase 雲端同步（firebase.js）及核心互動（views.js）的存檔兼容、競態保護與防錯規範。
---

# 遊戲狀態、雲端同步與互動防護規範

1. **存檔向後兼容（`state.js` / `views.js`）**：
   - 修改 `state` 資料結構時，必須同步更新 `sanitizeState()` 的舊版存檔升級與預設值回填邏輯（例如確保 `independentAttemptsKnown` 與 `assistedAttemptsKnown` 分母不小於對應答對題數，防止出現超過 100% 的異常比率）。
   - `buildSaveCode()` 匯出的精簡存檔物件必須完整保留 `subStats` 與 `scaffoldStats` 等統計欄位。

2. **雲端同步競態保護（`firebase.js`）**：
   - 所有跨時間的非同步雲端操作（如啟動檢查、手動同步 `getDoc` / `setDoc`），必須在發出請求前先保存當前 `session.id`（例如 `const startupId = session.id`）。
   - 在 `await` 完成後及 `catch` 區塊內，必須驗證 `if (session?.id !== startupId) return;`，防止學生在連線期間登出或重置本機進度時，被遲到的雲端回應覆蓋。

3. **戰鬥計時與全域快捷鍵防護（`views.js`）**：
   - `bossTimer` 等遊戲計時器必須檢查 `#reset-modal` 與 `#twsps-ol-modal` 是否處於開啟狀態（未包含 `hidden` class），彈窗開啟時應暫停蓄力與扣血。
   - 全域 `keydown` 快捷鍵監聽器必須排除 `INPUT`、`TEXTAREA` 與 `SELECT` 元素，避免學生輸入文字或操作下拉選單時誤觸作答。
