# Changelog

All notable changes to PR Commentor are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] — 2026-12-30

### Added

- **Templates.** Titles and descriptions each have their own list of templates. Each template is
  the output format sent to the AI. Two built-ins come with each kind: *Standard* and
  *Conventional Commits* for titles, *Summary* and *Per commit* for descriptions. Built-ins can be
  edited and restored; your own templates can be added, duplicated and deleted.
- **Split button on the PR page.** Generate Title and Generate Description now have a menu next to
  them: pick a template for this generation, add one-time instructions, or open template settings.
  Templates hidden with the eye icon stay out of the menu.
- **One-time instructions.** Extra instructions for the next generations on the current PR only,
  added after the template. They are cleared when you leave the page.
- **Try it out.** The Writing page generates with the template you are editing, on a sample PR or
  on a pull request URL of your own, and shows the full prompt that was sent. Nothing is written to
  GitHub.
- **First-run setup.** A new install asks for a GitHub token and one AI key. The provider is
  recognized from the key, and both are checked as you paste them.
- **GitHub token details.** The Connections page shows the account, whether the token can read
  private repositories, fine-grained tokens, the expiry date and an SSO reminder.

### Changed

- **New settings page.** Rebuilt with shadcn/ui and split into Writing, Connections and About.
  Output and UI language save automatically; connection changes are saved only when you click
  Save, and each AI provider has its own Test Connection button.
- **Custom Instructions are now Shared rules.** They are kept as they were, one for titles and one
  for descriptions, and are sent with whichever template you use. Your earlier Style choice becomes
  the default description template.
- **Prompt order.** The prompt is now built as: PR data, the template (Output Format), Shared rules,
  then one-time instructions.
- **Buttons follow GitHub's look**, in light and dark themes, on the new and the old editors.

### Fixed

- **The Generate Description button is back in GitHub's new comment editors.** It was injected into
  a toolbar GitHub hides, so it never appeared. Pages reached through GitHub's in-app navigation
  now get the buttons too.

## [1.3.0] — 2026-09-29

### Added

- **Google Gemini provider.** Gemini joins Claude and GPT, using Google's native `generateContent`
  API. Thinking models (Gemini 2.5 and later) get extra output budget so their thinking tokens do
  not crowd out the answer.
- **One API key per provider.** Claude, OpenAI and Gemini each keep their own key and model, so
  switching providers no longer overwrites a key. The provider list shows which ones have a key
  and which one is active; **Use this provider** switches the one the GitHub buttons use.
  Settings from earlier versions are migrated automatically.
- **Fast / Balanced / Best shortcuts.** One click picks the newest available model in that tier
  for the selected provider.
- **Grouped model list.** Models are grouped by generation, newest first, with tier and reasoning
  tags. Dated snapshots are folded behind a toggle, and typing searches all of them.
- **Compatibility warnings.** The settings page warns when the chosen model cannot generate text
  here, or is not in the model list for the current key (for example a retired model).

### Changed

- **Requests adapt to each model generation.** Claude models that think by default (generation 5)
  get room for thinking tokens, and titles are generated at low effort on models that support it.
  Claude Opus 5 / 5.5, Sonnet 5.5 and Fable 5 / 5.1 opt into server-side refusal fallbacks.
  GPT-5 and o-series titles use low reasoning effort. When a model rejects a parameter, the request
  is retried without it and the result is remembered on this machine for the next request.
- **Model scans leave out unusable models.** OpenAI audio, image, embedding, realtime, TTS,
  Codex and `-pro` (Responses API only) models no longer appear; Gemini scans keep only models
  that support `generateContent`. Claude scans record each model's published effort support and
  output limit.
- **Clearer errors.** A retired or unknown model, a safety refusal, and a response cut off by the
  token limit each produce a specific message instead of a raw API error.
- Default models updated: `claude-sonnet-5-5`, `gpt-5-mini`, `gemini-2.5-flash`. Saved model
  choices are kept.

## [1.2.1] — 2026-09-29

### Fixed

- **Compare pages opened from a branch's "Compare & pull request" link now work.** URLs of the
  form `/compare/{branch}` (no `base...`) diff against the repository's default branch; they
  were rejected with "Could not parse GitHub URL". The default branch is now looked up from the
  GitHub API when the URL names only the head.

### Changed

- The release package shrank from 817 KB to 68 KB: source maps, build metadata and an unused
  full-size icon are no longer shipped.

## [1.2.0] — 2026-08-07

### Added

- **Separate custom instructions for each button.** The single Custom Instructions field is now
  split into **For Title** and **For Description**, each prepended only to its own prompt. Title
  generation and description generation no longer have to share one set of instructions.
  Both fields are available in all 16 UI languages.
- **Searchable model dropdown.** The Model field is now a real combobox: click or press ↓ to
  browse every known model, type to filter with the matched text highlighted, and use ↑/↓/Enter
  to pick one. Any model name can still be typed in by hand — nothing in the list is enforced.
- **Automatic model scan.** Models are fetched when Settings opens with an API key present, when
  the API key changes, and when the provider is switched. Each provider+key pair is fetched only
  once per session, and an automatic scan that fails stays silent — only the Scan button reports
  errors.
- **Extension version in Settings.** The version from `manifest.json` is shown next to the
  product name in the page header.

### Fixed

- **GPT-5 and o-series models no longer fail with an unsupported-parameter error.** Those models
  reject `max_tokens` and require `max_completion_tokens`. The parameter is now chosen from the
  model name, and if the API rejects the choice the request is retried once with the other
  parameter — so model names that do not exist yet keep working. Requests using
  `max_completion_tokens` also reserve extra budget for reasoning tokens, which are billed
  against that limit before any visible output is produced.
- Model scanning no longer drops `o4`-and-later reasoning models from the OpenAI list.

### Changed

- **"Summary" is now "Description" throughout the UI.** The GitHub button reads **Generate
  Description**, the output style option reads **PR Description**, and the extension description
  in `manifest.json` was updated to match. Translations updated for all 16 UI languages.
- Custom instruction fields are stacked vertically in Settings rather than placed side by side.
- `npm run build` now runs `tsc --noEmit` first, so type errors block the build and the publish
  script. A standalone `npm run typecheck` is available for checking without building.

### Migration

- Existing settings are migrated automatically on read: a saved `prefixPrompt` from 1.1.0 or
  earlier is copied into both **For Title** and **For Description**, preserving the previous
  behaviour where one field fed both prompts. No action is required.

### Notes

- Internal identifiers (`summaryPrompt`, `GENERATE_SUMMARY`, the `summary` output-style value)
  are unchanged, so no stored setting is invalidated by the rename.
- The generated description still opens with a `**Summary**` section — that heading describes a
  section *within* the PR description and was intentionally left as is.

## [1.1.0] — 2026-03-18

### Added

- UI language support for the settings page in all 16 supported languages.
- Inline review comments — Generate Description works in inline review comment threads, not just
  the main PR comment box.
- Token visibility toggle (eye icon) on the GitHub Token and API Key fields.
- Brand icon in the settings page header.

### Changed

- Model Scan filters OpenAI results to chat-capable models (`gpt-*`, `o1*`, `o3*`).
- Output language expanded to 16 languages.

## [1.0.1] — 2026-03-03

### Added

- Support for `/compare/*` pages, so a description can be generated before the PR exists.
- `publish:ext` script for version bumping, building, and packaging a release zip.

### Fixed

- Compare URL parsing and content script match patterns.

[1.4.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.3.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.2.1]: https://github.com/PhantasWeng/pr-commentor/releases
[1.2.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.1.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.0.1]: https://github.com/PhantasWeng/pr-commentor/releases
