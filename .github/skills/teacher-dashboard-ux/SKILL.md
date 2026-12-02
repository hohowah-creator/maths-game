---
name: teacher-dashboard-ux
description: 教師管理後台（teacher-dashboard.js）與學校平板／中文輸入法兼容規範。在修改教師後台、搜尋篩選、弱項分析或 CSV 匯出功能時使用。
---

# 教師管理後台與學校裝置兼容規範

1. **中文輸入法組字保護（IME Composition Safety）**：
   - 渲染搜尋或篩選介面時，必須將「輸入框容器」與「結果列表容器（如 `#dashboard-results`）」分離。
   - 監聽 `#student-search` 的 `input` 事件時，只可局部重繪結果列表容器，嚴禁重建 `<input>` 節點本身，以免中斷倉頡、速成或拼音輸入法的組字狀態。

2. **iPad / Safari 匯出兼容**：
   - 匯出 CSV 檔案時，內容開頭必須加上 UTF-8 BOM（`\uFEFF`），確保學校電腦的 Excel 開啟繁體中文不會亂碼。
   - 觸發下載後，必須使用 `setTimeout(() => URL.revokeObjectURL(url), 1000)` 延遲釋放 Blob URL，避免 Safari / iOS WebKit 中斷下載。

3. **弱項分析模組對應**：
   - 統計細分題型弱項時，必須透過統一對應表將所有細分前綴（包括 `bar_*` 對應至 `m14`）正確歸類至所屬主模組。
