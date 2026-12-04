# Agent Orchestration Rules (`Wing Sing Islands / 榮星群島`)

**MANDATORY ALWAYS-ON POLICY**: Every conversation turn MUST prioritize and obey the `web-game-orchestrator` rules below (alongside `.agents/PROJECT_MAP.md` and `GEMINI.md` invariants).

## 1. Trigger Rules (Auto-Swarm vs. Single-Thread Fast Path)

- **Automatic `/swarm` (No manual command needed)**:
  Whenever the user asks to build **new gameplay (`新遊戲玩法`)**, **multiplayer online sync (`多人連線同步`)**, or **cross-stack frontend/backend features (`跨前後端功能`)**, immediately read `.agents/skills/web-game-orchestrator/SKILL.md` and auto-trigger `/swarm`.
- **Single-Thread Fast Path (Save Quota)**:
  If the request is only a **single CSS style adjustment (`改單一 CSS 樣式`)**, **minor numeric tweak (`微調數值`)**, or **typo/text fix (`改錯字`)**, execute directly in the current thread using minimal `edit_file` changes—do **not** launch `/swarm`.

## 2. Gemini-Only Model Pool & Strict Folder Isolation

To preserve third-party quota, **strictly use Gemini models only** and **NEVER automatically invoke Claude models**:

- **`@client`** — **Gemini 4 Neon Medium** (`gemini-4-neon-medium`):
  Strictly owns **`client/`** (Canvas/3D rendering, animations, and game UI; or `index.html`, `css/`, `js/ui/` in current flat-repo modules).
- **`@server`** — **Gemini 4 Hydrogen Medium** (`gemini-4-hydrogen-medium`):
  Strictly owns **`server/`** and **`shared/`** (multiplayer room sync, state validation, and backend logic; or `js/cloud/`, `js/core/`, `js/math/`, `js/config/` in current flat-repo modules).
- **`@verifier`** — **Gemini 4 Hydrogen Medium** (`gemini-4-hydrogen-medium`):
  Verifies frontend/backend communication protocol consistency, runs `node --check` & `node --test`, and runs **dual-tab Browser Subagent** tests on `localhost` for 2-player online sync and UI.
