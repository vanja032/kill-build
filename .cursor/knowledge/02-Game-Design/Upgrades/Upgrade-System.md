---
tags: [design, upgrades]
---

# Upgrade System

On level-up (see [[Progression]]), the game pauses and offers **3 cards**. Player picks **1**. Each upgrade stacks to **level 3**.

Implemented: `UpgradeScene` + `client/src/upgrades/{catalog,apply,idea,clion,junie}.ts`. Draft tunables in `UPGRADES` ([[Decision-Log|D-008]]).

| Card | Effect | Product line on card |
|------|--------|----------------------|
| [[IntelliJ-IDEA]] | Bullets pierce / chain to an extra enemy | Smart Java & Kotlin IDE |
| [[CLion]] | + Fire rate & move speed | C/C++ IDE built for performance |
| [[Junie]] | **Lv1** orbit companion (no guns). **Lv2+** arms shooting / DPS. Card title/blurb from `upgradeCardsForRun(run)` | JetBrains AI coding agent |

Upgrade UI: responsive 3-card layout (`UpgradeScene`) fits short landscape phones; hit areas refresh on resize.

Stretch products (backlog): PyCharm, WebStorm, TeamCity, DataGrip, Air.

New upgrades → [[Upgrade-Template|Upgrade Template]].
