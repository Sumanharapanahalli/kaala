# Kaala for your AI agent

Kaala works for two readers at once:
- **You** see your days in the app (`dist/kaala.html`).
- **Your agent** (Claude, Hermes, Gemini CLI, Codex, or anything that speaks MCP or can run a command) asks the same engine for the same answers while it plans your time:
  - the best hour for a call;
  - which free slot suits a contract;
  - which week suits a trip.

Everything runs on your machine. The agent receives scores, verdicts and time windows. It never receives your birth date, time or place. Whatever the agent passes to its own model is up to the agent.

## 1. Your profile

Copy `personal.example.json` to `personal.json` in the repository root and fill it in:
- `birth`, `birthLat` and `birthLon` for your birth;
- `lat`, `lon` and `tz` for where you live now.

`personal.json` is git-ignored. To keep it elsewhere, set `KAALA_PROFILE=/path/to/profile.json`.

## 2. Connect your agent

The server is `agent/mcp.js`: MCP over stdio, with no dependencies. It speaks both the `initialize` handshake (MCP 2024-11-05 to 2025-11-25) and the stateless 2026-07-28 protocol. The examples run it in Docker, with the repository mounted read-only. Replace `/home/you/kaala` with your path. With Node 18 or later you can also run `node /home/you/kaala/agent/mcp.js` directly.

**Claude Code**
```sh
claude mcp add kaala -- docker run --rm -i -v /home/you/kaala:/app:ro node:20-slim node /app/agent/mcp.js
```

**Claude Desktop, Gemini CLI and any other client with an `mcpServers` file.** Claude Desktop uses `claude_desktop_config.json`; Gemini CLI uses `~/.gemini/settings.json`.
```json
{
  "mcpServers": {
    "kaala": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "-v", "/home/you/kaala:/app:ro", "node:20-slim", "node", "/app/agent/mcp.js"]
    }
  }
}
```

**Hermes Agent** (`~/.hermes/config.yaml`)
```yaml
mcp_servers:
  kaala:
    command: "docker"
    args: ["run", "--rm", "-i", "-v", "/home/you/kaala:/app:ro", "node:20-slim", "node", "/app/agent/mcp.js"]
```

**Codex** (`~/.codex/config.toml`)
```toml
[mcp_servers.kaala]
command = "docker"
args = ["run", "--rm", "-i", "-v", "/home/you/kaala:/app:ro", "node:20-slim", "node", "/app/agent/mcp.js"]
```

Hermes, Gemini CLI and Codex also have a one-line `mcp add` command. Check its options with `--help`. Keep `-i` (stdio needs it) and never add `-t`.

**Agents without MCP** can run the same tools from a shell. Each prints JSON:
```sh
docker run --rm -v /home/you/kaala:/app:ro node:20-slim node /app/agent/cli.js list
docker run --rm -v /home/you/kaala:/app:ro node:20-slim node /app/agent/cli.js find_dates '{"activity":"travel","length_days":7,"within_days":120}'
```

## 3. The tools

| Tool | Use it to | Main inputs |
|---|---|---|
| `rank_times` | rank the free slots your calendar allows, best first. This is the scheduling tool. | `activity`, `candidates: [{start, end}]` |
| `best_windows` | find the best hours on one day | `activity`, `date`, `count` |
| `find_dates` | find the best day or stretch within weeks or months (the app's Year finder) | `activity`, `length_days`, `within_days`, `from` |
| `day_summary` | see one day at a glance; `detail: true` adds the hourly timeline | `date` |
| `now` | see what this hour favours, plus the running dasha | none |
| `periods` | see the Vimshottari, Yogini and Ashtottari dashas, Sade Sati, the Varshaphala year and the next turning points | `date` |
| `chart` | get the birth-chart summary: planets, yogas and doshas, karakas, arudhas | none |
| `activities` | list the 18 activity keys, the five areas and the scale | none |

**Inputs and scale:**
- `activity` is one of the 18 activity keys (`talks`, `travel`, `money`, `health` and so on), an area (`Work`, `Money`, `Personal`, `Health`, `Mind`) or `overall`.
- Times are RFC 3339 with an offset, or `YYYY-MM-DDTHH:MM` in your time zone. Answers come back in RFC 3339 in your time zone.
- `place: {lat, lon, tz}` reads a trip abroad.
- Scores run from 5 to 95 around 50: 60 or more is "go", 40 or less is "avoid". The `windows` list marks the traditional periods without changing any score:
  - to avoid: Rahu Kalam, Yamaganda, Gulika, Chandrashtama;
  - to use: Abhijit, Brahma muhurta, the good Choghadiya.

## 4. What the agent is told

On connecting, the server gives the agent these working rules, in `agent/kaala.js` `INSTRUCTIONS`:
- **Order of calls:** get the free slots first, then `rank_times`.
- **Advisory only:** Kaala never overrides calendar conflicts, deadlines, travel logistics, health or safety, or what you asked for.
- **How to suggest:** offer the result as a preference with one plain reason.
- **Language:** plain words, with planets named only when you ask why.

For example, you ask "Book a call with the bank next week". The agent reads your free slots, calls `rank_times` with `activity: "talks"`, and proposes "Tuesday 15:00 — a steadier time for agreements". You can open Tuesday in the app and see the same score.

## 5. Checks

`test/agent_check.js` runs inside `test/run_all.sh`. It checks four things:
- the tools' answers equal the engine's, including the app's Year finder;
- bad input is refused;
- a real MCP session works in both protocol eras, and the CLI works;
- no answer carries the birth details.
