export type TemplateKind = 'title' | 'description'

export const TEMPLATE_KINDS: readonly TemplateKind[] = ['title', 'description']

/** Output-format instructions for one kind of text. */
export interface Template {
  id: string
  kind: TemplateKind
  name: string
  body: string
  /** Cannot be deleted, but can be edited and restored. */
  builtin?: boolean
}

export interface StoredTemplate extends Template {
  /** False when hidden: kept, but left out of the menu on the PR page. */
  enabled: boolean
  /** A built-in template that no longer has its original text. */
  modified: boolean
}

export interface TemplateState {
  templates: Record<TemplateKind, StoredTemplate[]>
  /** Always the id of a template in the list above, and an enabled one if there is any. */
  active: Record<TemplateKind, string>
}

export const SUMMARY_TEMPLATE_ID = 'builtin-summary'
export const PER_COMMIT_TEMPLATE_ID = 'builtin-per-commit'

/** The first template of each kind is its default. */
export const BUILTIN_TEMPLATES: Record<TemplateKind, Template[]> = {
  title: [
    {
      id: 'builtin-title',
      kind: 'title',
      name: 'Standard',
      builtin: true,
      body: 'The title must be ≤72 characters, use imperative mood (e.g. "Add", "Fix", "Update"), and accurately describe the main purpose of the changes.',
    },
    {
      id: 'builtin-conventional',
      kind: 'title',
      name: 'Conventional Commits',
      builtin: true,
      body: `Use the Conventional Commits format: type(scope): subject
- type is one of feat, fix, refactor, perf, docs, test, build, ci, chore
- scope is optional; use the main area that changed
- subject is in imperative mood, starts in lowercase and has no trailing period
- the whole title must be ≤72 characters`,
    },
  ],
  description: [
    {
      id: SUMMARY_TEMPLATE_ID,
      kind: 'description',
      name: 'Summary',
      builtin: true,
      body: `Generate a PR summary with these sections:
1. **Summary** - What this PR does in 2-3 sentences
2. **All Commits** - Every commit listed above MUST appear here, grouped by theme if helpful. Do not skip or omit any commit.
3. **Testing Notes** - What reviewers should focus on testing`,
    },
    {
      id: PER_COMMIT_TEMPLATE_ID,
      kind: 'description',
      name: 'Per commit',
      builtin: true,
      body: `For each commit listed above, write a concise 1–2 sentence explanation of what that commit does and why. Use the commit message and the changed files as context. Format the output as:

**Commit 1: <commit title>**
<explanation>

**Commit 2: <commit title>**
<explanation>

...and so on.`,
    },
  ],
}
