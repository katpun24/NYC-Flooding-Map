# Water Has Receipts

An interactive map that helps New York City residents see a projected future coastal floodplain, understand what that layer does and does not say, and find practical ways to prepare a home and a neighborhood.

The experience turns a public climate dataset into something you can explore. It is a prototype built with free tools and public data. A working, accurate map comes before decoration.

## What you are looking at

The blue area is New York City’s published **2080s 100-year coastal floodplain**.

NYC Open Data describes the layer as the 100-year floodplain for the 2080s, based on FEMA Preliminary Work Map data and the New York Panel on Climate Change’s 90th percentile projection of 58 inches of sea-level rise. The City published it through the Mayor’s Office of Climate and Environmental Justice (MOCEJ).

The live file is a GeoJSON `FeatureCollection` with one `MultiPolygon`. It has no separate coordinate-system tag. This map reads it as WGS 84 longitude, then latitude, checks that the shape lands on New York City, and frames the camera to the returned bounds. Coordinates are not swapped, and a failed download is never replaced with a sample polygon.

## What the layer means

- This is a modeled future floodplain, not the year a specific home will flood.
- A “100-year” floodplain is a statistical risk category. It does not mean flooding happens only once every 100 years, and it does not by itself give the annual probability at a particular property.
- The published table contains the floodplain shape and an id. It does not include flood depth, a building inventory, or a damage estimate.
- Coastal flooding and stormwater flooding are different hazards. This layer is the coastal floodplain only.
- The result depends on the FEMA preliminary maps and the sea-level rise assumption it uses. Those inputs can be revised. Treat the map as an educational planning tool, not a certainty and not an official property-level flood assessment.
- A location inside the blue area, or beside it, is a geographic comparison with this mapped layer. Proximity to the polygon does not determine a home’s risk.

## The map

- Navigable 3D-capable map of New York City, using [MapLibre GL JS](https://maplibre.org/) and a free [OpenFreeMap](https://openfreemap.org/) light basemap (OpenMapTiles and OpenStreetMap). No API key and no paid map service.
- The floodplain is a translucent blue overlay. Streets and labels stay visible underneath.
- Zoom, pan, rotation, tilt, and a control that resets the camera to the floodplain bounds.
- A legend, an overlay toggle, and attribution for the dataset and the basemap.
- Loading, empty-data, network-error, parsing-error, and retry states.
- A layout that keeps the map primary on desktop and on a phone.

Building footprints on the basemap stay flat. OpenFreeMap’s free tiles expose an approximated drawing height and do not say which buildings have a recorded height, so this prototype does not extrude them or present those values as a city survey or as flood depth. Buildings are not shown as submerged.

## Prepare a home

The guide separates general preparedness from a property-specific assessment. Nothing on the page guarantees that a measure will prevent flooding or damage, and it does not prescribe one retrofit or a year by which every home must be altered.

**Prepare now.** Learn local coastal flood hazards and official alerts, keep important documents and essential supplies reachable, learn evacuation routes and household needs, and review insurance questions with a qualified provider.

**Investigate during planned maintenance or renovation.** Ask qualified professionals about flood exposure, moisture, drainage, and flood-resistant materials. Learn where utilities and essential equipment sit. Check the building codes, permits, and insurance requirements that apply before a change.

**Seek a property-specific assessment.** Consult a qualified architect, engineer, or other appropriate professional before major structural work or moving utilities. Use official flood-risk tools for a particular property.

Official resources linked in the app:

- [NYC Flood Hazard Mapper](https://www.nyc.gov/site/planning/data-maps/flood-hazard-mapper.page)
- [NYC Housing Preservation and Development: resiliency](https://www.nyc.gov/site/hpd/services-and-information/resiliency.page)
- [Notify NYC](https://a858-nycnotify.nyc.gov/notifynyc/)
- [NYC Open Data: 2080s 100-year floodplain](https://data.cityofnewyork.us/Environment/Sea-Level-Rise-Maps-2080s-100-year-Floodplain-/ek8y-fsqz/about_data)

## Data

The endpoint lives in one place, `src/config/datasets.js`, so another inspected floodplain dataset can be added later.

| | |
| --- | --- |
| Dataset | Sea Level Rise Maps (2080s 100-year Floodplain) |
| Publisher | Mayor’s Office of Climate and Environmental Justice (MOCEJ) |
| GeoJSON | `https://data.cityofnewyork.us/api/v3/views/ek8y-fsqz/query.geojson?accessType=DOWNLOAD` |
| JSON fallback | `https://data.cityofnewyork.us/resource/ek8y-fsqz.json` |
| About | [NYC Open Data dataset page](https://data.cityofnewyork.us/Environment/Sea-Level-Rise-Maps-2080s-100-year-Floodplain-/ek8y-fsqz/about_data) |

The app requests the GeoJSON endpoint first. If that request fails, it tries the JSON endpoint and converts rows that carry `the_geom`. A successful response is cached in memory for the browser session. Geometry is checked for finite coordinates and closed polygon rings before it is drawn.

## Project layout

| Path | Role |
| --- | --- |
| `src/config/datasets.js` | Dataset names and endpoints |
| `src/data/` | Fetching, errors, and geometry checks |
| `src/map/` | Map setup, camera, floodplain layer, building decision |
| `src/ui/` | Guide behavior and loading or error states |
| `index.html` | Introduction, methodology, and preparedness copy |

## Run it

```bash
npm install
npm run dev
```

Then open the local address Vite prints. `npm run build` writes a static site to `dist/`.

## Not in this prototype

These were left for later, and only after their own datasets and assumptions are understood:

- Comparing this 2080s layer with a separate 2100 floodplain
- Searching an address and describing that point as a geographic comparison, not a risk determination
- Neighborhood vulnerability data
- A distinct stormwater-flooding layer
- A guided tour for nontechnical users
- Surveyed 3D building heights

This single polygon is not animated into a timeline, and intermediate years are not invented.
