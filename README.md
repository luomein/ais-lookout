# Lookout AIS

Single-owner vessel tracking for Taiwan. Each installation has its own database. Everyone with access to an installation can read tracks, including GPS positions, and change shared pins. Keep it private. AIS data may be delayed. Use only for observation.

## Data Source

A new browser starts with Demo traffic and own MMSI 416001234. Existing browsers retain saved choices. Git repo means the feed defined by this deployment's repository. Select Device GPS for the optional own-transponder exclusion and Taiwan fallback picker, or Vessel MMSI for the feed search. The manual fallback is a display center only.

### Changing providers

1. Copy parsers/mpb.mjs to a new standalone module such as parsers/custom.mjs. Export a synchronous function named `parse(data)` using the declaration `export function parse(data) { ... }`. Keep helpers inside the file. Imports, other exports and external dependencies are unsupported.
2. Return an array of unique vessels. Each row needs `id` (MMSI string, preferably nine digits), `n` (name), `x` (longitude), `y` (latitude). Optional fields are `s` (knots), `c` and `heading` (degrees), `type` (AIS code), `d` (destination) and `time` (Taiwan report time, YYYY/MM/DD HH:mm:ss, required for vessel search). Use null for unknown numbers.
3. Set name, endpoint, parser and any non-secret headers in site.json. The server sends an HTTPS GET and passes decoded JSON to the parser. Use only trusted, reviewed parser code. Never commit credentials. The browser receives normalized AIS data via /ais and provider metadata via /source-info.
4. Restart the local server, or run `node build.mjs` and redeploy. Run `node source-test.mjs` to check provider switching with a temporary offline fixture. Taiwan coastline coverage and Taiwan time formatting remain unchanged. All non-demo providers share the existing live database scope and pins.

## Local SQLite

Use Node 22.13 or newer. No npm packages are required. Run these commands in the project directory.

```sh
node test.mjs
node db-test.mjs
node server.mjs
```

Open http://127.0.0.1:8741 and select Configuration → Database. The default file is lookout.sqlite in the server's working directory. To use another file, stop the server, create a private directory and start with a server-side path.

```sh
mkdir -p "$HOME/LookoutData"
LOOKOUT_DB_PATH="$HOME/LookoutData/lookout.sqlite" node server.mjs
```

Use a new file or an existing Lookout database. A different path selects another database and does not copy history. For a remote installation, keep the loopback listener behind an authenticated HTTPS reverse proxy and use persistent storage. Keep databases, backups and sidecar files outside public directories.

## Cloudflare Worker with your own D1

Use your own Cloudflare account and Wrangler. GitHub Pages alone cannot run the Worker or the AIS proxy. The browser uses same-origin /ais and /tracks endpoints. Database access stays on the server.

1. Run `npx wrangler login` and `npx wrangler d1 create lookout`.
2. Copy wrangler.example.jsonc to wrangler.jsonc. Replace the placeholder with your database ID. Keep the binding name DB. If you chose another database name, change database_name and the commands below.
3. Build and apply the schema to your new database.

```sh
node build.mjs
npx wrangler d1 migrations apply lookout --remote
npx wrangler deploy
```

4. The example disables workers.dev and preview URLs. Configure Cloudflare Access for your chosen hostname and all paths, restricting access to your own identity, before attaching that hostname to the Worker. Verify anonymous access is blocked on both / and /tracks?usage. Keep other routes disabled. Preserve the protected route in your own Wrangler configuration.
5. Sign in, open Configuration and refresh usage. Verify Cloudflare D1 appears and test recording with demo traffic first.

[Cloudflare D1 setup](https://developers.cloudflare.com/d1/get-started/) · [Migrations](https://developers.cloudflare.com/d1/reference/migrations/) · [Worker routing](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)

## Storage and portability

Database usage reports allocated database bytes, including indexes and unused pages, plus counts of saved sessions, frames and pins. Each frame can hold multiple vessels. Counts combine older and current formats, separating demo from MPB/GPS. Browser preferences and temporary unpinned tracks are excluded.

The SQL migrations in drizzle are shared by SQLite and D1. For a native iOS port, bundle the numbered SQL files and apply them in order to a SQLite file in Application Support. Track the local schema with PRAGMA user_version (1 after 0000, 2 after 0001, 3 after 0002, 4 after 0003, 5 after 0004). Store captured times as Unix milliseconds and MMSIs as strings. Preserve the frame JSON format and pin scopes in worker.mjs. Use a native storage layer for reads and writes. A local iOS file starts independent of the website. Import or sync would be separate features.

Before publishing source, omit deployment-specific project identifiers, private configuration, database files and Git history. Choose a license and review redistribution rights for the MPB data separately. Coastline data derived from [Natural Earth](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/).

### Saved repositories

In Configuration → Data Source → Git repo, enter a public GitHub URL such as https://github.com/luomein/ais-lookout.git and save. The server reads site.json from the default branch on save. Saving again refreshes that snapshot. History is shared across this installation and the most recently saved URL is first. Demo traffic leaves it unchanged. Restrict write access to trusted users.

The parser path must match the installed parser. The endpoint must match the deployed site.json endpoint or an HTTPS URL in its optional allowedEndpoints array. Only the primary endpoint receives the deployment headers. Remote scripts and headers are ignored. Deploy reviewed code to install a new parser. Apply migration 0005_repository_history.sql before upgrading.

For the native app, see [iOS provider configuration](IOS-FEEDS.md).
