# PR Commentor

[English](../README.md) | 繁體中文

> AI 自動生成 PR 描述與標題，直接在 GitHub 頁面內完成，無需複製貼上。

![PR Commentor](./pr-commentor.jpg)

PR Commentor 在每個 GitHub Pull Request 的留言工具列中注入 **Generate Description（生成描述）** 按鈕，並在 PR 標題欄位旁注入 **Generate Title（生成標題）** 按鈕。點一下即可透過 GitHub API 抓取完整 diff 與 commit 歷史紀錄，送給 AI 模型後直接將結果填入文字框，準備好可以直接送出。

---

## Chrome Web Store

### 詳細說明

**PR Commentor** 在 GitHub Pull Request 頁面中直接加入 AI 驅動的「Generate Description」與「Generate Title」按鈕，讓你不用再從頭手寫 PR 說明，AI 幫你分析 commit 與 diff，快速完成初稿。

**使用流程**

1. 開啟任意 GitHub Pull Request（或開 PR 前的 compare 頁面）。
2. 在留言工具列點擊 **Generate Description** — 擴充功能會透過 GitHub API 抓取 PR 元資料、所有 commit 及完整 diff，再送給你選擇的 AI 服務。
3. 生成的描述會立即填入留言框。編輯後直接送出。
4. 點擊 PR 標題欄位旁的 **Generate Title**，根據相同資料得到一個簡潔的祈使語氣標題（≤ 72 字元）。

**功能特色**

- **支援兩大 AI 服務** — 可選擇 Claude（Anthropic）或 GPT（OpenAI）。使用自己的 API 金鑰，所有資料不離開瀏覽器。
- **兩種輸出格式** — *PR Description* 產生整體描述（包含摘要、commit 清單、測試注意事項）；*Per-commit* 則逐一說明每個 commit 做了什麼。
- **輸出語言** — 支援 16 種語言：English、繁體中文、简体中文、日本語、한국어、Español、Português、Français、Deutsch、Italiano、Русский、ไทย、Tiếng Việt、Bahasa Indonesia、Türkçe、Nederlands，隨時可在設定中切換。
- **自訂指令** — 分為 **用於標題** 與 **用於描述** 兩個欄位，各自加在對應的 prompt 前（例如：「請標出缺少測試的地方，並聚焦於資安影響」），強制套用團隊規範。
- **模型掃描** — 手動輸入模型名稱，或點擊 Scan 從 API 自動列出可用模型。
- **連線測試** — 一鍵驗證 API 金鑰與模型是否正常運作。
- **支援私有 repo** — 設定具備 `repo` 權限的 GitHub Token 即可使用私有儲存庫。
- **介面語言** — 設定頁面本身也支援全部 16 種語言，讓你用自己習慣的語言進行設定。
- **Inline review comment 支援** — Generate Description 不僅可用於主留言框，也支援 code review 時的 inline comment thread。
- **Token 顯示切換** — GitHub Token 和 API Key 欄位有眼睛圖示，可切換密碼顯示/隱藏。
- **智慧模型過濾** — Scan 功能會過濾 OpenAI 模型，只顯示 chat 類模型（`gpt-*`、`o1*`、`o3*`），保持清單精簡。
- **深色模式相容** — 使用 GitHub 原生 CSS 自訂屬性，所有主題下皆顯示正常。
- **GitHub SPA 導航支援** — 在 PR 之間切換頁面時無需重新整理，按鈕持續運作。

**所需權限說明**

- `storage` — 透過 `chrome.storage.sync` 將設定（Token、API 金鑰、偏好）儲存在瀏覽器本地。除 GitHub 與 AI 服務的 API 外，不會傳送至任何伺服器。
- `activeTab` — 讀取目前的 GitHub PR 網址，以取得 owner、repo 和 PR 編號。
- `api.github.com`、`api.anthropic.com`、`api.openai.com` 的主機權限 — 擴充功能直接從瀏覽器呼叫這些 API，不經過任何中介伺服器。

**隱私政策**

GitHub Token 與 AI API 金鑰僅儲存於 Chrome 的加密同步儲存空間，且只會傳送給各自對應的服務（GitHub 與你選擇的 AI 服務）。PR Commentor 不收集、傳輸或記錄任何資料。

---

## 功能一覽

| 功能 | 說明 |
|---|---|
| Generate Description | 在任意留言框（含 inline review comment）插入完整 PR 描述（概述 + commit + 測試注意事項） |
| Generate Title | 在標題欄旁建議一個簡潔的 PR 標題（≤ 72 字元，祈使語氣） |
| AI 服務 | Claude (`claude-sonnet-4-6`) · GPT (`gpt-4o`) — 完全可自訂 |
| 輸出格式 | **PR Description**（整體描述）或 **Per-commit**（逐一說明每個 commit） |
| 輸出語言 | 16 種語言（EN、繁中、简中、日、한、ES、PT、FR、DE、IT、RU、TH、VI、ID、TR、NL） |
| 介面語言 | 設定頁面支援全部 16 種語言 |
| 自訂指令 | 產生標題與產生描述各有獨立的 prefix prompt |
| 模型掃描 | 自動抓取可用模型；OpenAI 過濾為 chat 類模型（`gpt-*`、`o1*`、`o3*`） |
| 連線測試 | 一鍵驗證 API 金鑰與模型設定 |
| Token 顯示切換 | 眼睛圖示可切換 GitHub Token 與 API Key 的顯示/隱藏 |
| 私有 Repo | 使用具備 `repo` 權限的 GitHub Token 即可支援 |
| Compare 頁面 | 支援在 `/compare/*` 頁面（開 PR 前）使用 |
| SPA 導航 | 支援 GitHub Turbo / SPA 頁面切換，無需重新整理 |
| 深色模式 | 使用 GitHub CSS 變數，自動適應各種主題 |

---

## 安裝方式

### 從 Chrome Web Store 安裝 *（建議）*

在 [Chrome Web Store](https://chromewebstore.google.com) 搜尋 **PR Commentor**，點擊 **加到 Chrome**。
直接安裝連結：[Chrome Web Store 的 PR Commentor 頁面](https://chromewebstore.google.com/detail/pr-commentor/oeeinalbokfbkelchgmkpabjohggnppl)。

### 手動安裝（unpacked）

```bash
git clone https://github.com/your-username/pr-commentor.git
cd pr-commentor
npm install
npm run build
```

1. 開啟 `chrome://extensions`
2. 開啟右上角的 **開發人員模式**
3. 點擊 **載入未封裝項目** → 選擇 `dist/` 資料夾

---

## 設定說明

擴充功能安裝後會自動開啟設定頁面，之後可隨時點擊擴充功能圖示重新開啟。

![連線頁面 — 各家 AI 提供商的金鑰與模型](./pr-commentor3.jpg)

### 1. GitHub Personal Access Token

用於透過 GitHub API 讀取 PR 資料。

- 前往 **GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)**
- 建立一個具備 **`repo`** 權限的 Token（私有 repo 必須；純公開 repo 用 `public_repo` 即可）
- 將 Token（`ghp_…`）貼入 **GitHub Token** 欄位

> **Fine-grained token** 在組織 repo 上使用前需要組織管理員審核核准。建議直接使用 Classic Token，設定後立即生效。

### 2. AI 服務與 API 金鑰

選擇 **Claude** 或 **GPT**，貼上對應的 API 金鑰：

| 服務 | 取得金鑰位置 |
|---|---|
| Claude（Anthropic） | [console.anthropic.com](https://console.anthropic.com) |
| GPT（OpenAI） | [platform.openai.com](https://platform.openai.com) |

點擊 **Scan** 自動列出可用模型，或直接手動輸入模型名稱。
點擊 **Test Connection** 確認設定正確。

### 3. 輸出偏好

![撰寫頁面 — Template、共用規則與試生成](./pr-commentor4.jpg)

| 設定 | 選項 |
|---|---|
| 格式 | PR Description · Per-commit |
| 語言 | 16 種語言（EN、繁中、简中、日、한、ES、PT、FR、DE、IT、RU、TH、VI、ID、TR、NL） |
| 自訂指令 | 自由輸入文字，**用於標題** 與 **用於描述** 會分別加在各自 prompt 的開頭 |

完成後點擊 **Save settings** 儲存。

---

## 使用方式

![PR 頁面上的 Generate Title、Generate Description 按鈕與 Template 選單](./pr-commentor2.jpg)

### 生成 PR 描述

1. 開啟一個 GitHub Pull Request。
2. 點擊留言框 — PR 描述欄、一般留言區域，或 code review 的 inline comment thread。
3. 點擊留言工具列中出現的 **Generate Description** 按鈕。
4. 稍候幾秒，AI 生成的描述會自動填入文字框。
5. 視需要修改後送出。

支援 PR 頁面（`/pull/*`）與開 PR 前的 compare 頁面（`/compare/*`）。

### 生成 PR 標題

1. 開啟 GitHub PR 或 compare 頁面。
2. 點擊 PR 標題欄位旁的 **Generate Title**。
3. AI 根據 commit 與異動檔案建議一個簡潔、祈使語氣的標題。

---

## 開發

```bash
npm install          # 安裝相依套件
npm run dev          # 建置並監聽檔案變更（自動重新建置）
npm run build        # 正式建置 → 輸出至 dist/
npm run publish:ext  # 打包並發布擴充功能
```

> **注意：** `npm run dev` 使用 `vite build --watch` 而非 `vite`（Vite dev server）。`@crxjs/vite-plugin` v2 beta 與 Vite 5 的 dev server 存在相容性問題 — 產生的 `service-worker-loader.js` 會嘗試連線至 `localhost:5173`，但 Chrome Extension 的 service worker 無法正常運作。使用 `build --watch` 可產生正確的輸出，同時保留檔案變更時自動重新建置的功能。每次重新建置後，請至 `chrome://extensions` 重新載入擴充功能以套用變更。

**技術棧：** TypeScript · Vite · `@crxjs/vite-plugin` · Manifest V3

---

## 隱私與安全

- 所有 Token 與 API 金鑰儲存於 **`chrome.storage.sync`**（加密，隨 Chrome 登入帳號同步），除 GitHub 與你選擇的 AI 服務外，不會傳送至任何地方。
- PR Commentor 不含任何數據分析、遙測或第三方追蹤功能。
- 擴充功能僅在 `github.com/*/pull/*` 與 `github.com/*/compare/*` 頁面上啟動。

---

## 授權

MIT
