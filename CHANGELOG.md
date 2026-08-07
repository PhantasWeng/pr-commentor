# Changelog

All notable changes to PR Commentor are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] — 2026-08-07

### Added

- **Separate custom instructions for each button.** The single Custom Instructions field is now
  split into **For Title** and **For Description**, each prepended only to its own prompt. Title
  generation and description generation no longer have to share one set of instructions.
  Both fields are available in all 16 UI languages.

### Changed

- **"Summary" is now "Description" throughout the UI.** The GitHub button reads **Generate
  Description**, the output style option reads **PR Description**, and the extension description
  in `manifest.json` was updated to match. Translations updated for all 16 UI languages.
- Custom instruction fields are stacked vertically in Settings rather than placed side by side.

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

[1.2.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.1.0]: https://github.com/PhantasWeng/pr-commentor/releases
[1.0.1]: https://github.com/PhantasWeng/pr-commentor/releases
