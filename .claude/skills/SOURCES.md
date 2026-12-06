# Project skills: where they came from

Installed 2026-10-02 by copying skill folders (no installer scripts run).

| Skill | Source | Commit | License |
|---|---|---|---|
| `impeccable` | https://github.com/pbakaus/impeccable (`.claude/skills/impeccable`) | `508d7e8` | Apache-2.0 (`impeccable/LICENSE`) |
| `web-design-guidelines` | https://github.com/vercel-labs/agent-skills (`skills/web-design-guidelines`) | `063bee9` | MIT |
| `react-best-practices` | https://github.com/vercel-labs/agent-skills (`skills/react-best-practices`) | `063bee9` | MIT |

Notes:

- Impeccable's auto-run hooks (`.claude/settings.json` in its repo: SessionStart, PostToolUse on every Edit/Write, Stop) were deliberately **not** installed. Its commands still work; the first one that calls `scripts/impeccable` downloads the Impeccable engine binary to `~/.impeccable/bin/`, which Claude Code will ask permission to run.
- `web-design-guidelines` fetches the latest rules from `raw.githubusercontent.com/vercel-labs/web-interface-guidelines` on each review.
- To update, re-copy the folders from the repos above and bump the commit column.

The official Anthropic `frontend-design` and `Design` plugins are installed per user from the plugin directory, not stored here.
