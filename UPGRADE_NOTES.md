# MATAYA TAYA - Upgrade notes

## Changes in this pass

- Host-side match state handling: remote clients cannot set their own elimination (`out`) state.
- Only the selected Taya's tag counter is accepted during an active match.
- Remote position updates are clamped to reduce obvious teleporting.
- Ready state is only accepted while the room is in the lobby.
- GLB animation fallback: if a model does not contain a dedicated idle/walk/run/jump clip, the rig attempts to use another available locomotion clip instead of freezing.
- Mobile viewport safe-area spacing and touch behavior have been improved.

## Important limitations

- This remains a peer-hosted game, not a secure authoritative multiplayer server. A modified client or malicious host can still cheat.
- No realistic GLB character assets are bundled. Add licensed models to `public/models/` as described in `README.md`.
- Full gameplay, WebRTC connectivity, Android performance, and production deployment have not been tested in this environment.

## Local verification

The TypeScript source files passed a syntax/transpilation check. A full `npm run check` and `npm run build` could not be completed because dependencies could not be installed in this environment. Run:

```bash
npm install
npm run check
npm run build
npm run dev
```

Test with two separate browsers/devices, ideally on different networks, before sharing the deployment.
