# MeshRide implementation notes

## Audit findings and changes

| Original issue | Updated implementation |
|---|---|
| `RideMap.jsx` imported missing `useSessionRenewal` | Added renewal hook, connected it to the ride page and stabilized AuthContext callbacks. |
| `LiveMap.jsx` accepted only local position | Added group markers, timestamps, uncertainty circles and waypoint markers. |
| Offline implementation duplicated by unused legacy hook/service | Removed unused incompatible `useOfflineTracking`, `offlineService`, `OfflineStatus`; retained active Dexie queue. |
| New page load discarded pending position | Pending survives reload; explicit re-enable needed to upload. Stop sharing discards current pending position. |
| Socket retries could exhaust and room join could fail permanently | Added reconnect loop and authorized room retry/removal notification. |
| Socket authentication omitted user active flag | Added active-user check. |
| Expired token/temporary HTTP failure could stop sharing | Renew automatically and preserve last verified active ride on transient network/server errors. |
| Missing safety features | Added separation calculation/service, SOS and waypoint models/routes, and React safety panel. |
| No PWA support | Added manifest, generated shell service worker and install icons. |
| Frontend depended on root Tailwind installation | Removed unused Tailwind build plugin and made root scripts explicit. Existing authored CSS is retained. |
| No automated backend tests | Added Node test runner tests. |
| No deployment instructions | Added environment templates, same-origin build serving and README. |

## Design decisions

- Poll safety snapshots every five seconds while the authorized ride page is open; live GPS still uses Socket.IO. No background push or SMS.
- Monitor once per five seconds in a single server process. Leader-relative distance is straight-line, not road distance. Accuracy and age gates prevent stale data being treated as current.
- GPS queue is a single latest record per rider/ride, not a travel-history archive. Timestamp ordering makes location writes naturally idempotent for this purpose; the local UUID protects acknowledgement deletion. SOS has an explicit server-side unique event ID.
- Store SOS separately from GPS consent. A request persists locally before transmission and is never shown as delivered just because it is queued. It is not removed automatically on reload. Group acknowledgement and resolution are distinct.
- Checkpoint arrival is manually reported; no automated geofencing or routing engine added.
- Secrets, node_modules and old compiled dist outputs excluded. Use your original environment values privately or the supplied templates.

## Not fully verified / further engineering

The npm registry could not be reached from the preparation environment. The supplied dependency binaries are Windows-specific. Full client build and lint have not been run here; the checked source files parsed correctly. Tests do not validate actual MongoDB transaction persistence, TTL cleanup, browser lifecycle, distributed races, or real emergency delivery. Review retention/security for SOS and waypoint records, cross-tab behavior, multi-instance concurrency and deployment proxy configuration before production. Bluetooth/Wi-Fi Direct mesh transport is explicitly outside this MERN MVP; no direct peer-to-peer radio transport is implemented.
