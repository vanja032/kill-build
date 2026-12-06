---
tags: [design, upgrades]
---

# Upgrade System

On level-up (see [[Progression]]), **Solo** pauses and offers **up to 3 cards**. Player picks **1**. Each card unlocks a **unique power** once per run. After the pick, a black **tool about** panel shows a longer JetBrains product description; **OK** resumes play.

**Multiplayer:** **non-pause** picker. Server owns eligibility + apply (`mpUpgrades.ts`). **Full Solo product set** (20 × 3) is now in the MP pool and simulated authoritatively. Feel parity (arena backdrop lite, damage flash, controls hint, capped enemy HP bars) reused from Solo client visuals.

Implemented Solo: `client/src/upgrades/*` + `UpgradeScene`. MP: `shared/src/sim/mpUpgrades.ts` + `MpUpgradeOverlay`. Draft tunables in `UPGRADES` / `PROGRESSION` / `MP_PROGRESSION` ([[Decision-Log|D-008]], [[Decision-Log|D-022]], [[Decision-Log|D-024]]).

## Rules

- Each upgrade id can be selected **once** per run
- Already acquired ids never appear again
- Advanced steps require their prerequisite id
- A product returns only with its **next** unique power
- Completed chains drop out of the pool
- Fewer than 3 eligible cards → show what remains (or CONTINUE if none)
- All unlocked powers stay active for the run

## Products (3-step chains)

Official JetBrains SVG icons under `/assets/upgrades/{product}.svg`.

| Product | Theme |
|---------|--------|
| IntelliJ IDEA | Pierce → chain → smart target |
| CLion | Fire rate → move → overdrive |
| Junie | Orbit → shoot → multi-target |
| Air | Coding Agent → ACP Connect → Parallel Agents (1 → 2 → 4 agents; same combat effect) |
| PyCharm | Poison DoT |
| WebStorm | Electric aura |
| Rider | Crit chance / damage |
| DataGrip | Deadline fill per kill |
| GoLand | Parallel projectiles |
| RustRover | Damage reduction |
| PhpStorm | Rapid bursts |
| RubyMine | Explosive hits |
| TeamCity | Periodic AoE pulses |
| YouTrack | Priority mark |
| Qodana | Weaken nearby |
| ReSharper | Base damage |
| dotMemory | Regen |
| dotTrace | Cooldown reduction |
| dotCover | Multidirectional fire |
| Toolbox | Heal + shield |

New upgrades → [[Upgrade-Template|Upgrade Template]].
