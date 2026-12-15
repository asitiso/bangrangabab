# SDD ledger — plan: docs/superpowers/plans/2026-09-19-companion-adventure.md
Execution: native, user approved 진행.
Ruling: unborn repository with all original files untracked has no HEAD for a worktree. Use codex/companion-adventure and new adventure directory; preserve original files and bob.zip. No blanket staging.
Preflight: Tasks 1–6 share GameState, terrain, transition; pure transition and scene read-only contracts agree. Render-only entities never enter save.
Ruling: shell skill helpers require a committed baseline and Unix shell; maintain equivalent progress ledger here using PowerShell.
Tasks 1–6: integrated playable first-region implementation delivered; production fidelity and remaining scope are explicitly tracked in docs/ADVENTURE-VERIFICATION.md.
Ruling: Tasks 1–5 share small modules; build integration before task-complete records rather than claim isolated task completion while dependent UI is absent.
RED: tests/adventure.test.mjs missing modules failed. GREEN: 11 core tests passed.
Review: independent review found input dropped between simulation ticks, unapplied food/pack benefits, cave collision missing, climb slope condition, identical boss patterns and missing recovery choice.
RED: added pack/effect/collision tests; all 3 failed. GREEN: 14 tests passed after fixes. Cave sweep initially tunneled across obstruction; stop blocked sweep fixed root cause.
Visual check: initial camera shows fire overlapping player and oversized near label. Repositioned camp props and culled near labels; widened mobile camera.
2026-09-20: 50 automated tests pass, all adventure module/server syntax checks pass. Browser verified cooking/feeding, travel to merchant guild, joining, accepting and claiming quest, 212G restored after reload, and active quest progress. Portrait and landscape checked; console warning/error list empty.
Ruling: consolidate progression and puzzle transactions in rules.mjs, sound and short scene transitions in main.mjs rather than create extra modules with trivial wrappers.
Delivery scope: single-player 3D first region; five interiors, four quests, six recipes, eight chests, traversal and companion action. Simplified procedural models remain; no claim of full MMO or production art. Missing affinity milestones and device performance evidence listed in verification report.
Routing: root redirects to /adventure/; /index.html preserves old shared world. Explicit static allowlist verified, private persistence remains blocked.
Repository ruling: no blanket commit of pre-existing untracked user work in unborn repository; changes remain locally reviewable on codex/companion-adventure. bob.zip and original saved data untouched by staging.
