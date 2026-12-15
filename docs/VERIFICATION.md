# Verification — 2026-09-15

## Automated
- 24 Node tests pass: cooking/economy/save validation, world reward deduplication, pathfinding to town buildings and interior services, real two-client HTTP server, auth/origin/payload validation, server-side bounded movement/collision, guild prerequisites, accepted quest progress, combat/cooldowns/dodge/death/respawn, shared rewards, atomic persistence/reconnect and corrupted-file recovery.
- Syntax checks pass for app.mjs, world.mjs and server.mjs.

## Actual browser
- Portrait 390×844 world rendered with generated town map, transparent Mukoda/Fel/Sui sprites, camera and controls.
- Walked from square to guild using actual pathfinding. Entered building, approached receptionist, registered F-rank, accepted gathering and boar quests.
- Entered forest, visited both mushroom nodes, gathered; quest became 2/2.
- Server stopped/restarted; reconnected same F-rank character and retained 2/2 progress.
- Separate browser origins localhost and 127.0.0.1 created distinct sessions; both showed two connected players and shared town.
- Returned to guild and reported gathering quest; 55 G added to cooking wallet and 55 world upgrade tokens shown. Quest marked completed.
- Second player approached wild boar; companion skill reduced HP 65→10; normal attack killed it; wallet 180→195 G, 15 upgrade tokens.
- Entered grocery building, approached merchant, opened existing shop, bought sauce for 12 G (328→316), returned to the same world interior.
- Browser console returned no error/warning entries on final shopping/world check.

## Practical limits
This is a playable local 2D shared-world foundation, not a production-scale MMORPG or a shipped native mobile app. Public hosting, full account security, chat/trade/party systems and production load testing are not implemented. Cooking inventory remains browser-local while the world uses a persistent private server file. Browser controls were verified through map/tap movement; physical iOS/Android hardware and multi-touch joystick behavior are not yet device-tested.

## Review
Independent review found no confirmed important normal-flow defect. A possible indefinitely stalled network action was identified; requests now use an 8-second AbortController timeout.
