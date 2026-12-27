# MATAYA TAYA by MAKOYX
Original Filipino street-game survival, playable core (v0.1).

## Run
    npm install
    npm run dev      # open the URL in two browsers or devices
    npm run build

## Deploy to Vercel
Import the folder. Framework: Vite, build: `npm run build`, output: `dist`.

## Signaling and environment variables (all optional)
Signaling uses PeerJS (public cloud by default); gameplay travels over WebRTC DataChannels. No Vercel functions.
- `VITE_PEER_HOST`, `VITE_PEER_PORT`: your own PeerServer
- `VITE_ICE_SERVERS`: JSON list of STUN/TURN servers, e.g. `[{"urls":"turn:host:3478","username":"u","credential":"p"}]`
TURN is needed on some mobile networks. `VITE_` values are visible in the browser, so use short-lived TURN credentials.

## Controls
WASD, mouse (click to lock), Space, Shift, C or Ctrl. Touch: drag left to move, right to look. Use C on desktop, since Ctrl+W closes the tab.

## Not built yet
Floodway, the five other modes, audio, chat, taunt, pause/settings, graphics presets, full customization, reconnection, host migration, rigged semi-realistic characters.
