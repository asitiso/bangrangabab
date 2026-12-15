# Visual multiplayer world implementation plan

**Goal:** Replace text-choice adventure with movement, town interiors, guild missions and shared field combat.
**Architecture:** Independent server simulation and canvas frontend share world-data.mjs. Existing app owns cooking/economy; world rewards bridge through an explicit callback.
**Tech Stack:** Native browser canvas, Node HTTP JSON polling, no dependencies.
**Spec:** ../specs/2026-09-14-open-world.md

- [x] Define maps, portals, enemies, field nodes and quests in world-data.mjs.
- [x] Backend worker: implement and test world-sim.mjs/world-server.mjs; authoritative bounded movement, proximity interactions, cooldown combat, guild progression, reconnectable token sessions and atomic server saves.
- [x] Main worker: generate town, forest, interiors and sprite atlas; implement world.mjs/world.css canvas drawing and movement controls with short visual scene transitions, building interactions and shop/cooking integration.
- [x] Connect API in server.mjs, add new primary world entry in app.mjs, preserve original economy saves.
- [x] Test world sim and existing engine; browser validate movement and guild/field/shop cycle and two simultaneous sessions; review and resolve important findings. Evidence: docs/VERIFICATION.md.

Ruling: local same-server multiplayer foundation rather than claiming massive production MMO infrastructure — delivers observable shared gameplay without unrequested hosting/accounts costs.
