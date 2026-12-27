# Puerto Rico family itinerary

## Local preview

Run .\start.cmd from this folder in VS Code. Open http://127.0.0.1:3030/ and stop with Ctrl+C. Node 24 is recommended. The launcher falls back to the Node installation on this computer. No npm install is necessary.

Local edits stay in local.sqlite. The cloud database is separate. Run node test.mjs with the server stopped to exercise the API using an empty in-memory database. For temporary trusted Wi-Fi testing, use .\start.cmd --share and the LAN URL printed in the terminal. This local preview uses unencrypted HTTP.

## Cloudflare Workers deployment

The trip Worker uses worker.js and serves public/ through ASSETS. The DB binding in wrangler.json points to D1. Keep the repository root as the build root, leave the build command empty and use npx wrangler deploy as the deploy command.

1. Run schema.sql once in the D1 console to create the events table if needed.
2. Commit and push the Worker and configuration to the connected production branch.
3. Open https://trip.ptcstuntpros.workers.dev/ directly. Anyone can view, add, change and delete events. Keep sensitive information out of the itinerary.
4. Save an event and refresh a second browser to verify persistence.

The API lives in functions/plans.js. Local testing uses server.js and a separate SQLite database.
