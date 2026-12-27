# MATAYA TAYA by MakoyX

A browser-based Filipino street-game prototype built with React, Three.js, Vite and PeerJS.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL in two separate browser windows/devices. Create a room in one window, join with the room code in the other, then ready up and start.

## Validate and build

```bash
npm run check
npm run build
npm run preview
```

The build runs the TypeScript check before creating `dist/`.

## Deploy to Vercel

1. Push this folder to a Git repository.
2. Import it in Vercel and select **Vite**.
3. Build command: `npm run build`; output directory: `dist`.
4. Deploy. No server-side game process is required for the current PeerJS room-broker setup.

### Peer networking

The default PeerJS broker is used unless environment variables are provided. Optional Vite variables:

- `VITE_PEER_HOST`: your PeerServer hostname.
- `VITE_PEER_PORT`: PeerServer port (defaults to 443 when a custom host is set).
- `VITE_ICE_SERVERS`: JSON array of WebRTC ICE servers. A TURN server is recommended for restrictive mobile networks and carrier NAT.

PeerJS public-broker connectivity and peer-to-peer gameplay depend on the players' network/firewall conditions. The host now owns match-critical fields such as elimination state and the selected Taya's tag counter, and it clamps remote movement updates to reduce obvious teleporting. This is still a peer-hosted prototype, not a secure authoritative server: a modified client or malicious host can cheat. Do not attach payments, prizes, or valuable accounts to it.

## Rigged GLB characters (not bundled)

Put GLB files in `public/models/`:

- `character.glb` is the shared fallback for all characters.
- `char1.glb` through `char12.glb` override the shared model for each character slot.

Animation clip names should contain these words (case-insensitive):

- `idle`
- `walk`
- `run` or `sprint`
- `jump`
- `tag`, `punch`, `attack` or `interact`

Material names containing `shirt`, `top`, `jacket`, `hood`, `upper`, `pant`, `short`, `skirt`, `jeans`, `trouser`, `shoe`, `boot` or `sneaker` can be recolored. Use standard GLB textures/materials. Draco/Meshopt-compressed assets need their matching decoders configured before use.

Keep models lightweight for Android: reduce polygon counts and texture sizes, apply sensible texture compression, and test each GLB in the actual game. The project ZIP does not include third-party character assets. Check each asset's license before redistribution.

## Controls

- Keyboard: WASD move, mouse look, Shift sprint, Space jump, C crouch, T interact/tag.
- Touch: left side drag joystick, right side drag to look, on-screen action buttons.

## Current testing status

The source includes safer player-data parsing, host-owned match-critical state, bounded remote movement updates, defensive connection handling, GLB dimension checks, animation fallbacks when clips are missing, graphics quality limits and resource cleanup. These are code-level safeguards, not proof of live multiplayer reliability. Test `npm run check`, `npm run build`, then run two clients on separate devices/networks. Test GLB files after adding them.


## Latest maintenance notes

- Remote clients cannot directly set their own `out` state or change the selected Taya.
- Only the selected Taya's incoming tag counter is accepted during an active round.
- Remote movement updates are clamped to limit large position jumps.
- GLB animation selection falls back to available locomotion clips when a model lacks a dedicated idle, walk, run, or jump clip.
- The project still uses procedural characters until compatible GLB assets are added under `public/models/`.
