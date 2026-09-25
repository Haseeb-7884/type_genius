// Per-Game Level Progression (Phase 1, item 3 — docs/PROJECT_PLAN.md
// section 5). One shared level count for every implemented game rather
// than per-game config, so the level map (components/games/game-level-
// map.tsx) and the unlock logic (lib/storage/game-stats.ts) never need to
// special-case a game. Levels unlock by finishing a play at the current
// frontier level — not a score threshold — which is what keeps this
// uniform across games with very different scoring systems; per-level
// difficulty scaling (speed/complexity ramping with level) is a fast-
// follow noted in PROJECT_PLAN.md, not part of this pass.
export const GAME_LEVEL_COUNT = 10;
