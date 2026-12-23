## PLANET U1 — Automatic Discord Update Logging

Whenever you complete a meaningful build, feature update, bugfix, git commit/push, release, or UI screenshot capture in this repo, automatically log it to **PLANET U1** on Discord:

```bash
node /Users/u1/Documents/Antigravity/discord-server/log-update.mjs \
  --project lifelog \
  --version "<version, tag, or date>" \
  --title "<concise headline>" \
  --added "<new feature>" \
  --changed "<change summary>" \
  --fixed "<bug fixed>" \
  --source "Antigravity" \
  --mirror
```

- For git commits/pushes, prefer `--from-git --repo . --source "Antigravity" --mirror`.
- Attach non-sensitive build screenshots, previews, or logs with repeatable `--attach <path>` flags (max 10 files, 8 MB each; first image embeds in the card).
- **Safety:** Never attach `.env*`, API keys, tokens, webhook URLs, `.sqlite*`, `.db*`, credentials, real personal/family health data, or child photos (`log-update.mjs` blocks secret/database filenames automatically).
- If no webhook URL is saved locally yet, do not fail the task—finish the work and note it in one line.

## Prompt Auto-Logging (GitHub + PLANET U1 Discord)

Whenever you enter or generate a new prompt for this project, automatically log it to **GitHub (`docs/prompt-log.md`)** and **PLANET U1 on Discord**:

```bash
node /Users/u1/Documents/Antigravity/discord-server/log-prompt.mjs \
  --project lifelog \
  --title "<short title>" \
  --prompt "<prompt text>" \
  --tool "Antigravity" \
  --result "<short outcome>" \
  --github --mirror
```
- Secrets, API keys, payment keys, DB URLs, and webhook URLs are redacted automatically before writing.
