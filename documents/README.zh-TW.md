# PR Commentor

[English](../README.md) | 繁體中文

> AI 自動生成 PR 描述與標題，直接在 GitHub 頁面內完成，無需複製貼上。

![PR Commentor](./pr-commentor.jpg)

PR Commentor 在 PR 標題欄位旁加入 **Generate Title（生成標題）** 按鈕，並在每個 GitHub Pull Request 留言框加入 **Generate Description（生成描述）** 按鈕。點一下就會透過 GitHub API 抓取 commit 和 diff，連同你選的 Template 送給 AI，再把結果直接填入欄位，可以直接送出。

---

## Chrome Web Store

### 詳細說明

**PR Commentor** 在 GitHub Pull Request 頁面加入 AI 驅動的「Generate Title」與「Generate Description」按鈕。把團隊的格式寫成 Template 一次，之後每個標題和描述都由 AI 根據 commit 和 diff 照這個格式寫出初稿。

**使用流程**

1. 開啟任意 GitHub Pull Request，或開 PR 前的 compare 頁面。
2. 在留言工具列點 **Generate Description**。擴充功能會透過 GitHub API 抓取 PR 資訊、所有 commit 和 diff，送給你選的 AI 服務。
3. 描述會填入留言框，修改後送出即可。
4. 點標題欄位旁的 **Generate Title**，依照標題 Template 的格式產生標題。
5. 點按鈕旁的選單，可以換一個 Template，或加上臨時指令。

**功能特色**

- **Template** — 標題和描述各有自己的 Template。內建 *Standard*、*Conventional Commits*（標題）和 *Summary*、*Per commit*（描述），可以修改，也可以自己新增。點兩下 Template 就設為預設，不常用的可以從選單隱藏。
- **臨時指令** — 只對這個 PR 加上的指令，例如「強調 API 的破壞性變更」。離開頁面就清空。
- **共用規則** — 團隊的規則（例如「標題開頭加上 Jira 單號」），不管用哪個 Template 都會一起送出。標題和描述各一份。
- **先試再用** — 用範例 PR 或自己的 PR 試生成，還能看到實際送出的 prompt，不會寫入 GitHub。
- **三家 AI 服務** — Claude（Anthropic）、GPT（OpenAI）和 Gemini（Google）。每一家都有自己的金鑰和模型，三家都設好後一鍵切換。使用你自己的金鑰。
- **輸出語言** — 支援 16 種語言：English、繁體中文、简体中文、日本語、한국어、Español、Português、Français、Deutsch、Italiano、Русский、ไทย、Tiếng Việt、Bahasa Indonesia、Türkçe、Nederlands。
- **模型選擇** — **Fast / Balanced / Best** 會選該等級最新的模型。可搜尋的清單依世代分組，並收起帶日期的版本。也可以直接輸入任何模型名稱。
- **連線檢查** — 貼上金鑰就會自動檢查，每家 AI 都有自己的測試連線按鈕；GitHub Token 會顯示帳號、能否讀取私人 repo 和到期日。
- **在你寫字的地方都能用** — PR 描述、一般留言、inline review comment 和 compare 頁面，新版和舊版編輯器都支援。
- **介面語言** — 設定頁支援全部 16 種語言。
- **跟 GitHub 一致** — 按鈕使用 GitHub 本身的配色，淺色和深色主題都正常。
- **GitHub 頁面切換** — 在頁面之間切換不用重新整理，按鈕持續運作。

**所需權限說明**

- `storage` — 透過 `chrome.storage.sync` 把設定和 Template 存在瀏覽器裡。除了你設定的 GitHub 和 AI 服務 API，不會傳送到任何伺服器。
- `activeTab` — 讀取目前的 GitHub PR 網址，取得 owner、repo 和 PR 編號。
- `api.github.com`、`api.anthropic.com`、`api.openai.com` 的主機權限 — 擴充功能直接從瀏覽器呼叫這些 API 取得 PR 資料和生成內容。Gemini API 允許瀏覽器直接呼叫，不需要額外權限。

**隱私政策**

GitHub Token 和 AI API 金鑰只存在 Chrome 的同步儲存空間，也只會傳送給各自的服務（GitHub 和你選的 AI 服務）。PR Commentor 不收集、傳輸或記錄任何資料。

---

## 功能一覽

| 功能 | 說明 |
|---|---|
| Generate Title | 在標題欄旁依照標題 Template 的格式產生 PR 標題 |
| Generate Description | 在任意留言框（含 inline review comment）產生 PR 描述 |
| Template | 標題和描述各自的 Template；內建的可以修改，也能還原 |
| Template 選單 | 從按鈕選單切換 Template、加上臨時指令或開啟設定 |
| 共用規則 | 你自己的規則，每個 Template 都會套用（標題、描述各一份） |
| 試試看 | 用範例 PR 或自己的 PR 網址測試 Template，並查看完整 prompt |
| AI 服務 | Claude（`claude-sonnet-5-5`）· GPT（`gpt-5-mini`）· Gemini（`gemini-2.5-flash`）— 每家一把金鑰，隨時切換 |
| 輸出語言 | 16 種語言（EN、繁中、简中、日、한、ES、PT、FR、DE、IT、RU、TH、VI、ID、TR、NL） |
| 介面語言 | 設定頁支援全部 16 種語言 |
| 模型選擇 | Fast / Balanced / Best 捷徑，模型依世代分組，帶日期的版本收起 |
| 連線測試 | 每家 AI 各自測試；顯示 GitHub Token 的帳號、私人 repo 權限和到期日 |
| 私有 Repo | 使用具備 `repo` 權限的 GitHub Token 即可支援 |
| Compare 頁面 | 支援在 `/compare/*` 頁面（開 PR 前）使用 |
| 編輯器 | 支援 GitHub 新版和舊版留言編輯器 |
| 深色模式 | 使用 GitHub CSS 變數，跟著 GitHub 主題切換 |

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

安裝後會自動開啟設定頁，請你填入兩樣東西：GitHub Token 和一把 AI 金鑰。之後隨時點擊擴充功能圖示就能重新開啟。設定頁分成 **撰寫**、**連線** 和 **關於** 三頁。

### 1. GitHub Personal Access Token

用來透過 GitHub API 讀取 PR 資料。

- 前往 **GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)**
- 建立一個具備 **`repo`** 權限的 Token（私有 repo 需要）
- 在 **連線** 頁把 Token（`ghp_…`）貼到 **Personal access token** 欄位

貼上後會顯示帳號、能否讀取私人 repo，以及到期日。

> **Fine-grained token** 也可以用，但可能要組織管理員核准，而且只能讀取你授權的 repo。如果組織有啟用 SSO，要到 GitHub 授權這個 Token。

### 2. AI 服務與 API 金鑰

![連線頁面 — 各家 AI 提供商的金鑰與模型](./pr-commentor3.jpg)

每一家都有自己的金鑰和模型。標示 **使用中** 的那家會被 GitHub 上的按鈕使用，點 **改用這個提供商** 就能切換。

| 服務 | 取得金鑰位置 |
|---|---|
| Claude（Anthropic） | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| GPT（OpenAI） | [platform.openai.com](https://platform.openai.com/api-keys) |
| Gemini（Google） | [aistudio.google.com](https://aistudio.google.com/apikey) |

填入金鑰後會自動載入模型。點 **Fast**、**Balanced** 或 **Best** 選該等級最新的模型，也可以從清單選或直接輸入模型名稱。點 **測試連線** 確認可用，再按 **儲存**。這一頁的變更要按儲存才會生效。

### 3. Template 與共用規則

![撰寫頁面 — Template、共用規則與試生成](./pr-commentor4.jpg)

**撰寫** 頁分成 **標題** 和 **描述** 兩個分頁。

| 設定 | 說明 |
|---|---|
| Template | 送給 AI 的輸出格式。可以修改內建的（**還原原始內容** 可以改回來），或點 **新增 Template**。在 Template 上點兩下或按右鍵可設為預設；眼睛圖示可以讓它不出現在 PR 頁面的選單。 |
| 共用規則 | 你自己的指令，同一類的每個 Template 都會一起送出。以前叫做「自訂指令」，原本的內容都保留下來了。 |
| 輸出語言 | AI 寫作使用的語言，支援 16 種。 |
| 試試看 | 用你正在編輯的 Template，對範例 PR 或自己的 PR 網址試生成。**送出的 prompt** 會顯示實際送給 AI 的內容。 |

Template 和共用規則按 **儲存** 才會存；語言設定會自動儲存。

---

## 使用方式

![PR 頁面上的 Generate Title、Generate Description 按鈕與 Template 選單](./pr-commentor2.jpg)

### 生成 PR 描述

1. 開啟 GitHub Pull Request 或 compare 頁面。
2. 找到留言框 — PR 描述、一般留言，或 inline review comment。
3. 點工具列中的 **Generate Description**。
4. 幾秒後，描述會填入文字框。
5. 視需要修改後送出。

### 生成 PR 標題

1. 開啟 GitHub PR 或 compare 頁面，進入標題編輯。
2. 點標題欄位旁的 **Generate Title**。

### 切換 Template 或加上臨時指令

點任一按鈕旁的箭頭：

- **Template** — 換成另一個 Template，之後會一直使用它，直到你再換一個。
- **臨時指令…** — 只對這個 PR 加上的指令，會接在 Template 後面，離開頁面就清空。
- **管理 Template…** — 開啟撰寫頁。

---

## 開發

```bash
npm install          # 安裝相依套件
npm run dev          # 建置並監聽檔案變更（自動重新建置）
npm run build        # 正式建置 → 輸出至 dist/
npm run publish:ext  # 打包並發布擴充功能
```

> **注意：** `npm run dev` 使用 `vite build --watch` 而非 `vite`（Vite dev server）。`@crxjs/vite-plugin` v2 beta 與 Vite 5 的 dev server 存在相容性問題 — 產生的 `service-worker-loader.js` 會嘗試連線至 `localhost:5173`，但 Chrome Extension 的 service worker 無法正常運作。使用 `build --watch` 可產生正確的輸出，同時保留檔案變更時自動重新建置的功能。每次重新建置後，請至 `chrome://extensions` 重新載入擴充功能以套用變更。

**技術棧：** TypeScript · React · Tailwind CSS · shadcn/ui · Vite · `@crxjs/vite-plugin` · Manifest V3

---

## 隱私與安全

- 所有 Token 與 API 金鑰儲存於 **`chrome.storage.sync`**（隨 Chrome 登入帳號同步），除 GitHub 與你選擇的 AI 服務外，不會傳送至任何地方。
- PR Commentor 不含任何數據分析、遙測或第三方追蹤功能。
- 擴充功能僅在 `github.com/*/pull/*` 與 `github.com/*/compare/*` 頁面上啟動。

---

## 授權

MIT
