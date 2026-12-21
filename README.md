# Lookout AIS

Single-owner AIS vessel tracking. Each installation has its own database. Everyone with access to an installation can read tracks, including GPS positions, and change shared pins. Keep it private. AIS data may be delayed. Use only for observation.

## Data Source

A new browser starts with Demo traffic and own MMSI 416001234. Existing browsers retain saved choices. Git repo reads a compatible site.json from a public GitHub repository. See Generic AIS providers below. Select Device GPS, Vessel MMSI or Fixed position. Fixed position accepts signed decimal degrees or a point on the world map. Range and alarms use that point. Only eligible pinned vessels are recorded.

### Optional legacy server parser

1. Copy parsers/mpb.mjs to a new standalone module such as parsers/custom.mjs. Export a synchronous function named `parse(data)` using the declaration `export function parse(data) { ... }`. Keep helpers inside the file. Imports, other exports and external dependencies are unsupported.
2. Return an array of unique vessels. Each row needs `id` (MMSI string, preferably nine digits), `n` (name), `x` (longitude), `y` (latitude). Optional fields are `s` (knots), `c` and `heading` (degrees), `type` (AIS code), `d` (destination) and `time` (Taiwan report time, YYYY/MM/DD HH:mm:ss, required for timed alerts). Use null for unknown numbers.
3. Set name, endpoint, parser and any non-secret headers in site.json. The server sends an HTTPS GET and passes decoded JSON to the parser. Use only trusted, reviewed parser code. Never commit credentials. The browser receives normalized AIS data via /ais and provider metadata via /source-info.
4. Restart the local server, or run `node build.mjs` and redeploy. Run `node source-test.mjs` to check provider switching with a temporary offline fixture. Times are displayed in Taiwan time. All non-demo providers share the existing live database scope and pins.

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

### Generic AIS providers

Open Configuration → Data Source → Git repo, enter a public GitHub URL and choose Preview feed. Review the provider, endpoint and terms before confirming. Preview checks real positions without changing the active source. Choose Device GPS or Vessel MMSI and save. Each save reads site.json from the default branch and verifies that the configuration matches the approved preview. Save again to refresh the snapshot.

See [the shared JSON mapping format](IOS-FEEDS.md). The server supports a version 1 mapping or an object in parser. No remote scripts are executed. Legacy repositories without mappings require the installed parser and an approved endpoint. The local deployment can also use a mapping-only site.json. Apply migration 0005_repository_history.sql before upgrading.

The most recently saved source applies across the whole database. Demo traffic stays separate. Keep this deployment private and restrict write access to trusted users. The server makes outbound requests for public HTTPS data, with no redirects and no credentials. Use an internet-only runtime with no access to private networks. The local development server checks the resolved IPv4 address before connecting. Do not place secrets in site.json. Position timestamps display in Taiwan time. Coastlines are bundled worldwide.

## Offline world coastlines

Lookout embeds public-domain Natural Earth land polygons at three scales. Up to 20 nm uses 1:10 million, above 20 through 100 nm uses 1:50 million, and above 100 nm uses 1:110 million. Charts and summaries need no external map requests. These generalized outlines can omit small islands, harbor features and recent changes. Use official charts for navigation.
