# kill-build

KILL//BUILD — booth survival shooter (Phaser 3 + Express + TypeScript).

## Run (dev)

```bash
npm install
npm run build -w shared
npm run dev
```

- Client (Vite): http://localhost:5173/ (`/api` proxied to Express)
- Server: http://0.0.0.0:3000/

## Booth (phones on LAN)

```bash
npm run booth
```

Builds shared + client + server, then serves everything on port **3000**.

| Open on laptop / TV | Phones scan into |
|---------------------|------------------|
| `http://<lan-ip>:3000/booth` | `http://<lan-ip>:3000/` (player game) |

Host page shows the QR + live stats. Player UI has no QR. Firewall must allow inbound TCP 3000.

Dev host page: http://localhost:5173/booth.html

## Team setup

Full guide: [`.cursor/knowledge/05-Development/Team-Setup.md`](./.cursor/knowledge/05-Development/Team-Setup.md)

1. Clone under a parent folder. Keep [`.cursor/`](./.cursor/) tracked.
2. Prefer opening **`kill-build`** as the Cursor workspace.
3. Sibling helpers outside git: `link-cursor.ps1` / `link-cursor.sh` (real copy of `.cursor` if Cursor opens the parent — never a symlink).
4. Knowledge: [`.cursor/knowledge/00-Home.md`](./.cursor/knowledge/00-Home.md)
5. Parallel agents: [AGENTS_WORKTREES.md](./AGENTS_WORKTREES.md)

## Layout

```text
shared/   # @kill-build/shared — RunSubmit / Stats / BoothInfo types
client/   # Phaser 3 + Vite
server/   # Express + node:sqlite + QR
.cursor/  # skills, rules, knowledge
```

## Agent worktrees

- `../Agents/Agent1` → `agent/agent1`
- `../Agents/Agent2` → `agent/agent2`
- `../Agents/Agent3` → `agent/agent3`
- `../Agents/Agent4` → `agent/agent4`
- `../Agents/Agent5` → `agent/agent5`
