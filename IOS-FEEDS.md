# Configuring an AIS provider for web and iOS

Put a UTF-8 site.json (up to 32 KiB) at the root of a public GitHub repository on its default branch. Use a provider whose terms permit access, polling and recording. Never put secrets in a public configuration. The GitHub URL can end in .git.

In Configuration → Data Source choose Git repo, enter the URL and tap Preview feed. Review the endpoint and terms before confirming. Choose Device GPS or Vessel MMSI and save. Preview only reads data. Saving stores the approved settings on this device. Reopen and preview again to pick up repository changes. Existing installations with only a URL saved must save again. Stop recording before switching providers.

The endpoint must be a direct public HTTPS GET returning JSON without redirects, authentication or cookies. The app sends no device coordinates. Each device contacts GitHub for configuration and the selected service for reports. Use only public, authorized sources. Optional headers are Accept, Referer and X-Requested-With. Response size is limited to 24 MB. The example below uses a placeholder domain.

```json
{
  "name": "Example Harbor",
  "endpoint": "https://example.org/ships.json",
  "attribution": "Example Harbor Authority",
  "license": "https://example.org/terms",
  "mapping": {
    "version": 1,
    "rows": "data.ships",
    "fields": {
      "id": "mmsi",
      "n": "name",
      "x": "position.lon",
      "y": "position.lat",
      "s": "speed",
      "c": "course",
      "heading": "heading",
      "type": "aisType",
      "d": "destination",
      "time": "updated"
    },
    "speedUnit": "kn",
    "timeFormat": "iso"
  }
}
```

Use an empty string for rows when the response itself is an array. Field paths are relative to each report. Dots separate property names and zero-based array indices. Required fields are id (MMSI), x (longitude) and y (latitude) in decimal degrees. Other fields are optional. Courses and headings are degrees. Type is the numeric AIS vessel type. For speed use kn, km/h or m/s.

Use iso with an explicit time zone, unix for epoch seconds, milliseconds for epoch milliseconds, or local for YYYY/MM/DD HH:mm:ss with an offset such as "+08:00" alongside timeFormat. Reports without a verified timestamp cannot trigger proximity alerts. The display uses Taiwan time. The bundled coastline covers the Taiwan region. Pins and recorded sessions are shared by MMSI across live providers. Demo records remain separate.

Lookout interprets mapping (or an object in parser) as data only. It never loads scripts. The website also supports a legacy bundled parser for approved endpoints. Web requests go through the server. The latest saved provider is shared across devices using that website database.
