# Puerto Rico family itinerary

## Local preview

Run .\start.cmd from this folder in VS Code. Open http://127.0.0.1:3030/ and stop with Ctrl+C. Node 24 is recommended. The launcher falls back to the Node installation on this computer. No npm install is necessary.

Local edits stay in local.sqlite. The cloud database is separate. Run node test.mjs with the server stopped to exercise the API using an empty in-memory database. For temporary trusted Wi-Fi testing, use .\start.cmd --share and the LAN URL printed in the terminal. This local preview uses unencrypted HTTP.

## Cloudflare Pages setup

1. Create a Cloudflare D1 database called puerto-rico. Run the contents of schema.sql in its SQL console.
2. Connect a Git repository containing this folder to Cloudflare Pages. Set the root to the directory containing package.json, public and functions. Select no framework, use exit 0 as the build command and public as the output directory. Only public should be served as static files. Dashboard drag-and-drop does not deploy the function.
3. Under Pages project settings, bind the production D1 database to DB. Add a production secret called TRIP_KEY using a random 64-character hex string. Generate one locally with the PowerShell command below. Keep it out of Git. Do not use local as the key.
4. Redeploy after configuring the binding and secret. Leave preview deployments disconnected or use a different test database and key.
5. Open https://YOUR-PROJECT.pages.dev/#YOUR_KEY replacing both placeholders. Share the entire link only with family. The landing page is public. The key grants read, edit and delete access to all events. To revoke old links, change the secret and redeploy.
6. Test by adding an event in one browser and refreshing another with the full link. Changes appear on refresh and after saving. Outdated edits are rejected.

~~~powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

## Files

Edit public/index.html, public/style.css and public/app.js for the website. functions/plans.js handles GET and POST at /plans. server.js is only for local development. The public/_routes.json file limits function calls to the API.

https://developers.cloudflare.com/pages/functions/bindings/
