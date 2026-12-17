# MeshRide — Group Ride Safety (integrated MVP)

JavaScript-only MERN application for motorcycle group coordination. This release is an update to the supplied source archive, not a replacement design. It preserves the existing account, session, ride and dashboard flows.

## Quick start on Windows (PowerShell)

1. Extract the ZIP into a new directory. Keep your original project as a backup. Open the extracted `MeshRide` directory in VS Code.
2. Use Node.js 22.12+ or 24 LTS (the supplied dependency lockfiles target the newer Vite/Mongoose releases). Internet access to npm is required for a fresh install.
3. In the project root:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm run install:all
```

Edit `server/.env` in VS Code: use your existing Atlas URI and a strong JWT secret. The server deliberately selects database `meshride`. MongoDB must support transactions (Atlas or a replica set). The archive does not contain live credentials. If migrating your old `.env`, keep its real values and add `SERVE_CLIENT=false`. Keep the frontend `.env` at the localhost values for local development. Do not paste secrets into public repos or chats. If your uploaded original contained credentials, rotate them before any public sharing.

4. Stop any earlier MeshRide servers (Ctrl+C in their original terminals). In two separate terminals at the new project root:

```powershell
# Terminal 1
npm run server
```

```powershell
# Terminal 2
npm run client
```

Open http://localhost:5173. API health: http://localhost:5000/api/v1/health. Existing accounts and rides are available if you point to the same database. Do not start duplicate servers on port 5000.

5. From a third terminal at the root:

```powershell
npm test
npm run build
```

The root package is now a command wrapper; dependencies are installed separately in `server` and `client`. The app uses its authored CSS directly; the previously root-installed Tailwind plugin was removed from Vite because no utility classes or Tailwind directives remain in the app. Existing client/server lockfiles are retained. No new third-party dependency is required.

## Implemented features

- Registration/login, rotating refresh sessions, protected ride management and private authenticated Socket.IO rooms.
- Device GPS, multiple rider markers, freshness and accuracy indicators; position sharing requires explicit opt-in. Server verifies membership and active ride on location updates and verifies recipients before sending.
- Latest position per rider and ride in MongoDB, with monotonic recorded-time protection, duplicate initial-write retry and seven-day last-upload retention via TTL index (MongoDB expiration is asynchronous).
- IndexedDB latest-pending location queue, conditional acknowledgement deletion, retry after reconnection, account/ride isolation, 24-hour upload window. A page reload retains pending data but requires opting in again; explicitly stopping sharing discards that ride's pending location. Previously shared positions can remain on the server until retention expires. Offline storage is not encrypted.
- Automatic access-token renewal, socket reconnect and room rejoin; periodic ride-status revalidation. Web Locks are used for cookie rotation when available. Access tokens remain in memory.
- Server-side leader-relative Haversine separation monitor (5-second scan). More than 3 km after considering accuracy margin, at least 15 seconds of advancing reliable evidence, and 2.7 km resolution threshold. Stale/missing measurements are uncertain, not proof of separation or safety. An unresolved alert stays open under uncertainty. Current alert state and latest transition timestamps persist; this is not a full alert history.
- Emergency SOS saved locally first and retried, idempotent server creation using scoped event UUID, group-visible open alerts, per-member acknowledgement, requester/leader resolution. An SOS on the server is not proof anyone has received help. Pending SOS is retained for the same account/ride; an ended ride cannot accept new SOS. There is no external emergency dispatch, SMS or push notification integration.
- Leader-created GPS checkpoints and meetup points, map markers, explicit member arrival reporting. Arrival is self-reported, not a geofence verification.
- PWA manifest, branded 192/512 icons and build-time precache of the application shell. No API/auth data or external map tiles are cached by the service worker. Browser install support varies. Cold offline launch cannot authenticate without a connection; a previously opened authenticated ride can retain local data while the browser runs. No guaranteed background GPS or synchronization on a locked/suspended device.
- Lazy-loaded ride map and optional same-origin static production deployment.

## Browser / database acceptance tests (run before a real ride)

Use separate Chrome profiles or normal/incognito windows for two development accounts. Create a planned ride, join as member, start as leader. Use DevTools Sensors overrides in a test ride only.

| Test | Expected outcome |
|---|---|
| Two riders join | Both see private ride room connected; unauthorized accounts cannot read or write the ride. |
| Enable location sharing | New measurements appear in both maps and `meshride.riderlocations`. |
| Distinct positions | Both markers appear; zoom out if necessary. |
| Stop one rider | No new uploads from that rider; old position becomes stale after 30 seconds. |
| Disconnect network, change GPS | IndexedDB `MeshRideOffline.pendingLocations` retains latest unsent measurement. |
| Reconnect | Pending position is submitted when authenticated and sharing enabled. Confirmed entry clears. |
| Reload while offline | App shell may load after production precache; authentication/ride loading still requires network. Pending data is retained. |
| Token near expiry | `/auth/refresh` succeeds; socket reconnects; GPS remains enabled if ride is still active. |
| Separation | Leader 28.6692,77.4538; member 28.7100,77.4538 (~4.5 km). Supply new GPS measurements for both over at least 15 seconds with accuracy <=100m. Alert should appear on both panels after the monitor and polling update. |
| Stale GPS | Stop new measurements; alert state becomes uncertain, never silently reports safety. |
| Separation recovery | Supply fresh positions within 2.7 km including uncertainty; alert resolves. |
| SOS online | Sender sees server confirmation; group sees open SOS; second rider acknowledges; sender or leader resolves. |
| SOS offline | Pending local SOS remains unconfirmed; after reconnect the same UUID is sent once logically. |
| Waypoint | Leader creates checkpoint/meetup; member sees map point and can report arrival. Non-leader create is forbidden. |
| Finish ride | Leader completes ride; clients eventually revalidate, stop sharing, and server refuses new active-only operations. |
| Session revoked | Protected endpoints reject expired/revoked sessions; room must reauthenticate. |

New collections: `separations`, `sos` (Mongoose collection naming may pluralize), `waypoints`. Existing `riderlocations` gains TTL index. Verify Atlas index creation before real deployment.

## Production deployment (optional single-origin setup)

Use an HTTPS reverse proxy or managed hosting platform with WebSocket support and a MongoDB replica set. Build the frontend with environment variables `VITE_API_URL=/api/v1` and `VITE_SOCKET_URL=` (empty uses the current origin in a production build). In PowerShell, from the root:

```powershell
$env:VITE_API_URL='/api/v1'
$env:VITE_SOCKET_URL=''
npm run build
Remove-Item Env:VITE_API_URL, Env:VITE_SOCKET_URL
```

Set server `.env`: `NODE_ENV=production`, `SERVE_CLIENT=true`, `CLIENT_URL=https://YOUR_PUBLIC_HOST`, `MONGO_URI=...`, `JWT_ACCESS_SECRET=...`. Start `npm start` from root. Express serves `client/dist` and SPA routes in addition to API and sockets. HTTPS is mandatory for production GPS and secure refresh cookies. Configure the hosting proxy for WebSocket upgrades, timeouts, trusted proxy/IP rate limiting and TLS; this project does not provision hosting or certificates. Prefer a single server instance for this MVP: distributed socket adapters, distributed monitor locking, outbox delivery, telemetry, backups and retention policies need additional production work. Never rely on the app as the sole safety system.

## Verification performed on this release

- Parsed all 27 frontend JS/JSX modules/configuration with the Babel parser from the supplied archive; checked relative static imports.
- `node --check` on every backend JavaScript file.
- Nine executable backend tests passed: Haversine math, sustained threshold and resolution, uncertainty and accuracy, GPS validation, unique index definitions, health/unauthenticated protected routes, unauthenticated Socket.IO rejection.
- Express app loaded using the supplied server dependencies, without opening the user's database.
- Full fresh Vite build could not be run in the preparation environment: npm DNS/network unavailable and the archive contains Windows native Vite dependencies. Real Atlas integration, browser GPS, PWA install, UI rendering, authorization races, reconnect, end-to-end tests and lint are not certified. Run the commands and acceptance tests above on your machine. Treat this as a feature-integrated MVP, not an error-free guarantee or production-certified emergency system.
