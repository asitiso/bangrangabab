# 이세계 방랑 밥 — 모바일 요리 모험

User approved the proposed mobile cooking/adventure direction and requested a more complete implementation.

## Product
Korean, portrait-first, single-player browser game. Mukoda, Fel and Sui appear in newly generated anime artwork. A forest camp is the home screen. The loop is shopping → timed cooking → feeding companions → expedition decisions → rewards and recipe unlocks. Clearly describe this as an unofficial fan game in settings.

## Scope
Five navigation screens: camp, cooking, adventure, supermarket, journal. Six recipes, three sequential areas, two companions with persistent affinity, chapter quests and claim-once rewards. Resource scarcity must never deadlock play: free gathering replenishes basic ingredients. Expeditions use three choices with visible tradeoffs and guaranteed small rewards. Cooking consumes ingredients on start and keeps its pending state across refreshes. Save locally after every state change, validate loaded data, allow export/import and explicit reset confirmation. No accounts, payments or external backend.

## Presentation
Warm ivory, dark forest green, orange food accents; large anime camp hero; illustrated dish cards; 44px touch targets; five fixed bottom tabs; comfortable 390px portrait layout, centered up to 480px on desktop. Reduced-motion support, accessible labels, modal focus management, scrollable content, safe-area padding. No remote font or runtime dependencies.

## Architecture
Static HTML/CSS/native ES modules. data.mjs owns recipes/items/regions. engine.mjs owns deterministic, testable gameplay and save validation. app.mjs renders views, dialogs and cooking input; styles.css owns responsive presentation. server.mjs provides a dependency-free local HTTP server. Generated raster artwork lives in assets. Node built-in test runner exercises economy, progression, persistence and replay prevention.

## Completion checks
Run automated tests and JS syntax checks. Start HTTP server. Verify real browser purchase/cooking/feeding/adventure/reward/save flow, inspect mobile-width layout and console. Document local start and phone-on-same-Wi-Fi instructions; do not imply public deployment or app-store release.
