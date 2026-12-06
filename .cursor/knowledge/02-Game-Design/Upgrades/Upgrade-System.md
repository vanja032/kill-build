---
tags: [design, upgrades]
---

# Upgrade System

On level-up (see [[Progression]]), the game pauses and offers **up to 3 cards**. Player picks **1**. Each card unlocks a **unique power** once per run. After the pick, a black **tool about** panel shows a longer JetBrains product description; **OK** resumes play.

Implemented: config-driven defs in `client/src/upgrades/defs.ts`, eligibility in `pool.ts`, derive in `powers.ts`, apply in `apply.ts`, cards in `UpgradeScene`. Draft tunables in `UPGRADES` / `PROGRESSION` ([[Decision-Log|D-008]], [[Decision-Log|D-022]]).

## Rules

- Each upgrade id can be selected **once** per run
- Already acquired ids never appear again
- Advanced steps require their prerequisite id
- A product returns only with its **next** unique power
- Completed chains drop out of the pool
- Fewer than 3 eligible cards → show what remains (or CONTINUE if none)
- All unlocked powers stay active for the run
- Toolbox **heal/shield** are one-shot on the card that grants them (later picks must not re-heal or refresh a spent shield)
- Verify: `npx tsx scripts/verify-upgrades.ts` from `client/`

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
