# Changelog

All notable changes to PR Commentor are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

[1.2.1]: https://github.com/PhantasWeng/pr-commentor/releases
[1.2.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.1.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.0.1]: https://github.com/PhantasWeng/pr-commentor/releases
