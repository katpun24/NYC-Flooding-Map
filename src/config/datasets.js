/**
 * Floodplain datasets live here so another published scenario can be added
 * later without rewriting the map. Only datasets whose metadata and geometry
 * have been inspected should be activated. This prototype draws one scenario.
 * It does not invent years between published layers.
 */
export const datasets = {
  slr2080s100yr: {
    id: "slr2080s100yr",
    title: "Sea Level Rise Maps (2080s 100-year Floodplain)",
    publisher: "Mayor's Office of Climate and Environmental Justice (MOCEJ)",
    geojsonUrl:
      "https://data.cityofnewyork.us/api/v3/views/ek8y-fsqz/query.geojson?accessType=DOWNLOAD",
    jsonUrl: "https://data.cityofnewyork.us/resource/ek8y-fsqz.json",
    aboutUrl:
      "https://data.cityofnewyork.us/Environment/Sea-Level-Rise-Maps-2080s-100-year-Floodplain-/ek8y-fsqz/about_data",
    contextUrl:
      "https://experience.arcgis.com/experience/6a3da7b920f248af961554bdf01d668b/page/Climate-Change",
  },
};

export const activeDatasetId = "slr2080s100yr";

export function getActiveDataset() {
  const dataset = datasets[activeDatasetId];
  if (!dataset) {
    throw new Error(`Unknown floodplain dataset: ${activeDatasetId}`);
  }
  return dataset;
}
