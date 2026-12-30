# PR Commentor

[繁體中文](./documents/README.zh-TW.md) | English

> AI-powered PR descriptions and titles, generated directly inside GitHub — no copy-pasting required.

![PR Commentor](./documents/pr-commentor.jpg)

PR Commentor adds a **Generate Title** button next to the PR title field and a **Generate Description** button to every GitHub pull request comment box. One click fetches the commits and diff from the GitHub API, sends them to your AI model with the template you chose, and puts the result straight into the field, ready to submit.

---

## Chrome Web Store

### Detailed Description

**PR Commentor** adds AI-powered "Generate Title" and "Generate Description" buttons to the GitHub pull request page. Write your team's format once as a template, and the AI drafts every title and description in it from your commits and diff.

**How it works**

1. Open any GitHub pull request, or the compare page before you open one.
2. Click **Generate Description** in the comment toolbar. The extension fetches the PR details, every commit and the diff from the GitHub API, and sends them to your AI provider.
3. The description is inserted into the comment box. Edit it and submit.
4. Click **Generate Title** next to the title field for a title in the format of your title template.
5. Open the menu next to either button to pick another template or add one-time instructions.

**Features**

- **Templates** — titles and descriptions each have their own templates. Start from the built-ins (*Standard* and *Conventional Commits* for titles, *Summary* and *Per commit* for descriptions), edit them, or write your own. Double-click a template to make it the default; hide the ones you rarely use from the menu.
- **One-time instructions** — add something for this PR only, such as "Highlight breaking API changes". It is cleared when you leave the page.
- **Shared rules** — your team's rules (for example "Start the title with the Jira ticket ID"), sent with every template. One set for titles, one for descriptions.
- **Try before you use** — generate with a template on a sample PR or one of your own, and see the exact prompt that was sent. Nothing is written to GitHub.
- **Three AI providers** — Claude (Anthropic), GPT (OpenAI) and Gemini (Google). Each keeps its own key and model, so you can set up all three and switch with one click. Bring your own keys.
- **Output language** — 16 languages: English, 繁體中文, 简体中文, 日本語, 한국어, Español, Português, Français, Deutsch, Italiano, Русский, ไทย, Tiếng Việt, Bahasa Indonesia, Türkçe and Nederlands.
- **Model picker** — **Fast / Balanced / Best** pick the newest model in each tier. The searchable list groups models by generation and folds dated snapshots away. Any model name can still be typed in.
- **Connection checks** — keys are checked as you paste them, each provider has a Test Connection button, and the GitHub token shows its account, whether it can read private repositories, and when it expires.
- **Works where you write** — the PR description, regular comments, inline review comments and the compare page, in GitHub's new and old editors.
- **UI language** — the settings page is available in all 16 languages.
- **Matches GitHub** — the buttons use GitHub's own colors, in light and dark themes.
- **GitHub navigation** — keeps working as you move between pages without a reload.

**Permissions used**

- `storage` — saves your settings and templates in your browser via `chrome.storage.sync`. Nothing is sent to any server other than the GitHub and AI provider APIs you configure.
- `activeTab` — reads the current GitHub PR URL to get the owner, repo and PR number.
- Host permissions for `api.github.com`, `api.anthropic.com` and `api.openai.com` — needed to fetch PR data and call the AI APIs directly from the extension. The Gemini API allows browser requests, so it needs no extra permission.

**Privacy**

Your GitHub token and AI API keys are stored only in Chrome's sync storage and are sent only to their own services (GitHub and your chosen AI provider). PR Commentor does not collect, transmit or log any data.

---

## Features

| Feature | Detail |
|---|---|
| Generate Title | Writes a PR title in the format of the title template, next to the title field |
| Generate Description | Writes a PR description in any comment box, including inline review comments |
| Templates | Separate templates for titles and descriptions; built-ins can be edited and restored |
| Template menu | Pick a template, add one-time instructions, or open settings from the button's menu |
| Shared rules | Your own rules, sent with every template (one set for titles, one for descriptions) |
| Try it out | Test a template on a sample PR or your own PR URL and see the full prompt |
| AI Providers | Claude (`claude-sonnet-5-5`) · GPT (`gpt-5-mini`) · Gemini (`gemini-2.5-flash`) — one key per provider, switch any time |
| Output Language | 16 languages (EN, 繁中, 简中, 日, 한, ES, PT, FR, DE, IT, RU, TH, VI, ID, TR, NL) |
| UI Language | Settings page available in all 16 languages |
| Model Picker | Fast / Balanced / Best shortcuts, models grouped by generation, dated snapshots folded away |
| Connection Test | Per-provider test; GitHub token account, private-repo access and expiry shown |
| Private Repos | Supported with a GitHub token with `repo` scope |
| Compare Pages | Works on `/compare/*` pages before a PR is created |
| Editors | GitHub's new and old comment editors |
| Dark Mode | Uses GitHub's CSS variables and follows its theme |

---

## Installation

### From Chrome Web Store *(recommended)*

Search for **PR Commentor** in the [Chrome Web Store](https://chromewebstore.google.com) and click **Add to Chrome**.
Direct install link: [PR Commentor on Chrome Web Store](https://chromewebstore.google.com/detail/pr-commentor/oeeinalbokfbkelchgmkpabjohggnppl).

### Manual (unpacked)

```bash
git clone https://github.com/your-username/pr-commentor.git
cd pr-commentor
npm install
npm run build
```

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** → select the `dist/` folder

---

## Setup

The settings page opens on first install and asks for two things: a GitHub token and one AI key. You can reopen it anytime by clicking the extension icon. It has three pages: **Writing**, **Connections** and **About**.

### 1. GitHub Personal Access Token

Required to read PR data through the GitHub API.

- Go to **GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)**
- Create a token with the **`repo`** scope (needed for private repos)
- Paste the token (`ghp_…`) into **Personal access token** under **Connections**

Once pasted, the page shows the account, whether the token can read private repositories, and when it expires.

> **Fine-grained tokens** work too, but your organization may have to approve them, and they only read the repositories you picked. If your organization uses SSO, authorize the token for it on GitHub.

### 2. AI Provider & API Key

![Connections page — API keys and models for each AI provider](./documents/pr-commentor3.jpg)

Each provider keeps its own key and model. The one marked **Active** is used by the GitHub buttons; click **Use this provider** to switch.

| Provider | Where to get a key |
|---|---|
| Claude (Anthropic) | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| GPT (OpenAI) | [platform.openai.com](https://platform.openai.com/api-keys) |
| Gemini (Google) | [aistudio.google.com](https://aistudio.google.com/apikey) |

Models are loaded once a key is entered. Click **Fast**, **Balanced** or **Best** for the newest model in that tier, or pick or type any model name. Click **Test Connection** to try it, then **Save**. Changes on this page are saved only when you click Save.

### 3. Templates and Shared Rules

![Writing page — Templates, shared rules, and a live try-out](./documents/pr-commentor4.jpg)

The **Writing** page has a tab for **Title** and one for **Description**.

| Setting | What it does |
|---|---|
| Templates | The output format sent to the AI. Edit a built-in (**Restore original** brings it back) or click **New template**. Double-click a template, or right-click it, to set it as the default. The eye icon hides it from the menu on PR pages. |
| Shared rules | Your own instructions, sent with every template of that kind. Formerly called Custom Instructions; yours were kept. |
| Output Language | The language the AI writes in. 16 languages. |
| Try it out | Generates with the template you are editing, on the sample PR or a PR URL of your own. **Prompt sent** shows exactly what went to the AI. |

Templates and shared rules are saved with **Save**; the languages save automatically.

---

## Usage

![Generate Title and Generate Description buttons with the template menu on a pull request page](./documents/pr-commentor2.jpg)

### Generate a PR Description

1. Open a GitHub pull request or compare page.
2. Find a comment box — the PR description, a regular comment, or an inline review comment.
3. Click **Generate Description** in its toolbar.
4. After a few seconds the description is inserted into the box.
5. Edit as needed and submit.

### Generate a PR Title

1. Open a GitHub PR or compare page and edit the title.
2. Click **Generate Title** next to the title field.

### Pick a template or add one-time instructions

Click the arrow next to either button:

- **Templates** — switch to another template. It stays selected until you pick another one.
- **One-time instructions…** — add instructions for this PR only. They are added after the template and cleared when you leave the page.
- **Manage templates…** — opens the Writing page.

---

## Development

```bash
npm install          # Install dependencies
npm run dev          # Build with watch mode (auto-rebuilds on file changes)
npm run build        # Production build → dist/
npm run publish:ext  # Package and publish extension
```

> **Note:** `npm run dev` uses `vite build --watch` instead of `vite` (Vite dev server). The `@crxjs/vite-plugin` v2 beta has compatibility issues with Vite 5's dev server — the generated `service-worker-loader.js` tries to connect to `localhost:5173`, which doesn't work for Chrome Extension service workers. Using `build --watch` produces correct output while still auto-rebuilding on every file change. After each rebuild, reload the extension in `chrome://extensions` to see your changes.

**Stack:** TypeScript · React · Tailwind CSS · shadcn/ui · Vite · `@crxjs/vite-plugin` · Manifest V3

---

## Privacy & Security

- All tokens and API keys are stored in **`chrome.storage.sync`** (synced to your signed-in Chrome profile) and are never sent anywhere except GitHub and your AI provider.
- PR Commentor does not include any analytics, telemetry, or third-party tracking.
- The extension only activates on `github.com/*/pull/*` and `github.com/*/compare/*` URLs.

---

## License

MIT
