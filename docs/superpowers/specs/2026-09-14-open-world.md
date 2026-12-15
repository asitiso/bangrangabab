# Visual exploration expansion

User explicitly requests replacing text-choice story progression with visible scenes, free movement, town stores, guild membership, missions, Zelda-like action exploration and MMORPG direction. User says continue implementation.

## Deliverable
Playable 2D portrait open-world foundation: joystick/keyboard/tap movement, rendered anime player and companions, town and forest transitions, interiors for market and guild, interactable shops, guild registration, accepted/trackable/completable field missions, real-time attacks/dodge/companion ability, shared players and enemies through the local Node server. Existing cooking and inventory remain usable. Large-scale persistent MMO operations and public deployment are outside what this local implementation can truthfully claim.

## Architecture
- world-data.mjs: authored walkable maps, building portals, node/enemy spawns, quests.
- world-sim.mjs: authoritative server movement, collision, combat, gathering, guild and quests.
- world-server.mjs: HTTP session + action + state transport using same-origin JSON; multiple clients share the same simulation.
- world.mjs/world.css: mobile canvas renderer, camera, input, scene transitions and world overlays.
- server.mjs: static files plus world API. World snapshots exclude session secrets.
- app.mjs: home world button, cooking/store callbacks and world quest rewards into local economy.

## Constraints
Story is shown through camera movement, location cards, visible characters and mission markers; no three-choice text adventure in the new primary flow. Shops are physical locations; guild has register/accept/turn-in interfaces. Short labels are allowed for controls, missions, prices and dialogue bubbles. Touch actions at least 44px. Shared combat rewards validated server-side. Same-server multiplayer must be verified with two sessions. No claims of production-scale MMO.

## Checks
Simulation tests: collision, bounded movement, damage cooldown, enemy death and reward once, guild prerequisite, progress tracked only after acceptance, scene transition proximity, session validation. Browser: move, enter guild, join/accept, enter market, go to field, gather/fight, turn in; check two clients share player/enemy state and preserve reconnect progress.
