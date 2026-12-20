Lookout AIS
Open index.html for demo mode. For GPS or Taiwan AIS run node server.mjs
in this directory with Node 22 or later. Visit http://127.0.0.1:8741.
No npm install needed. Stop the server with Control-C.

In Configuration > Data Source choose Demo traffic (Own MMSI 416001234)
or Git repo. For Git repo choose Device GPS or Vessel MMSI. The Taiwan
fallback picker is under Device GPS. See README.md for feed configuration.
Save and press Start. Hover for
details, click a target to pin it. Manage out-of-range recording in Vessels.
Increase range to view distant tracks in replay. Stop retains the session.
Live keeps 720 frames in memory. Vessels > Session reopens saved own and pinned tracks across MPB MMSIs and GPS, with demo sessions separate. Local SQLite requires Node 22.13+ and is separate from hosted D1. Run node db-test.mjs to check storage.
The MPB feed may be delayed or unavailable. TLS verification is enabled.
Use only for observation, never navigation.
Run node test.mjs for offline checks. Run node build.mjs for Worker output.
