# Kaala for your AI agent

Kaala works for two readers at once:
- **You** see your days in the app (`dist/kaala.html`).
- **Your agent** (Claude, Hermes, Gemini CLI, Codex, or anything that speaks MCP or can run a command) asks the same engine for the same answers while it plans your time:
  - the best hour for a call;
  - which free slot suits a contract;
  - which week suits a trip.

Everything runs on your machine. The agent receives:
- scores, verdicts and time windows;
- period lords and dates;
- your chart by sign, with no degrees.

The answers never state your birth date, time or place. Period dates and chart signs could still let someone estimate your birth date. Your agent passes the answers to its own model, so connect only agents you trust with that.

## 1. Your profile

Copy `personal.example.json` to `personal.json` in the repository root and fill it in:
- `birth`, `birthLat` and `birthLon` for your birth;
- `lat`, `lon` and `tz` for where you live now.

`personal.json` is git-ignored. To keep it elsewhere, set `KAALA_PROFILE=/path/to/profile.json`.

## 2. Connect your agent

The server is `agent/mcp.js`: MCP over stdio, with no dependencies. It speaks both the `initialize` handshake (MCP 2024-11-05 to 2025-11-25) and the stateless 2026-07-28 protocol. The examples run it in Docker, with the repository mounted read-only. Replace `/home/you/kaala` with your path. With Node 18 or later you can also run `node /home/you/kaala/agent/mcp.js` directly.

**Claude Code.** User scope makes it available in every project. Add it once per Claude account you use.
```sh
claude mcp add -s user kaala -- docker run --rm -i -v /home/you/kaala:/app:ro node:20-slim node /app/agent/mcp.js
```

**Claude Desktop, Gemini CLI and any other client with an `mcpServers` file.** Claude Desktop uses `claude_desktop_config.json`. Gemini CLI uses `~/.gemini/settings.json`, but check your version's docs.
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
If Hermes itself runs in a container, `docker` won't be available inside it. Mount the repository read-only into the Hermes container instead, and use `command: "node"` with `args: ["/path/in/container/kaala/agent/mcp.js"]`. That needs Node 18 or later in the container.

**Codex** (`~/.codex/config.toml`)
```toml
[mcp_servers.kaala]
command = "docker"
args = ["run", "--rm", "-i", "-v", "/home/you/kaala:/app:ro", "node:20-slim", "node", "/app/agent/mcp.js"]
```

Hermes and Gemini CLI also have a one-line `mcp add` command. Check its options with `--help`. Keep `-i` (stdio needs it) and never add `-t`.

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
- Scores run from 5 to 95 around 50: 60 or more is "go", 40 or less is "avoid".
- **Night hours:** Kaala scores the rising-sign periods that overlap 07:00 to 23:00, not the small hours. A time it cannot score comes back as `"unknown"` with a note. A span that is only partly scored carries a `scoredFraction`. The `windows` list marks the traditional periods without changing any score:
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
- no answer carries the birth details. Times outside the scored hours are checked too, as are the date-only year start and the degree-free chart.
