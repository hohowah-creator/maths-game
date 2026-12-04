# Project Workflow Rules (`Wing Sing Islands / 榮星群島`)

Every session in this repository MUST follow these quota- and quality-saving rules:

1. **Navigate via the Project Map First (`.agents/skills/project-map-navigator/SKILL.md`)**:
   - Read `.agents/PROJECT_MAP.md` before searching or opening code files.
   - Update `.agents/PROJECT_MAP.md` whenever you add, remove, rename, or reorganize files, exports, views, or key DOM IDs.

2. **Minimal-Diff Engineering (`.agents/skills/lazy-veteran-coder/SKILL.md`)**:
   - Read only the targeted line range around the needed function or block—never dump large files unnecessarily.
   - Make surgical `edit_file` changes; never rewrite whole files when a targeted edit works, and never add unrequested abstractions or boilerplate.

3. **Spec-First Incremental Delivery (`.agents/skills/spec-first-incremental/SKILL.md`)**:
   - Outline a concise 3–5 bullet micro-spec before non-trivial UI or logic changes, then implement and verify one small chunk at a time (`node --check` on modified JS files + relevant `node --test` suites).

4. **Design & Safety Invariants**:
   - Preserve all math generators, audio (`SFX`), save codes, keyboard shortcuts, and `cancelAnimationFrame` cleanup.
   - Follow `.agents/skills/web-ui-craft/SKILL.md` for all UI work (`1024x768` iPad landscape single-screen fit, WCAG AA >= 4.5:1 contrast, `#fcf9f2` light paper question cards, solid tactile handheld buttons).
