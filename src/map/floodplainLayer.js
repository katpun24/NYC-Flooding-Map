export const FLOODPLAIN_SOURCE_ID = "nyc-2080s-floodplain";
export const FLOODPLAIN_LAYER_ID = "nyc-2080s-floodplain-fill";

const FLOOD_COLOR = "#598ffd";
const FLOOD_OUTLINE = "#8987ec";

export function addFloodplainLayer(map, featureCollection) {
  const existing = map.getSource(FLOODPLAIN_SOURCE_ID);
  if (existing) {
    existing.setData(featureCollection);
    return;
  }

  map.addSource(FLOODPLAIN_SOURCE_ID, {
    type: "geojson",
    data: featureCollection,
  });

  map.addLayer(
    {
      id: FLOODPLAIN_LAYER_ID,
      type: "fill",
      source: FLOODPLAIN_SOURCE_ID,
      paint: {
        "fill-color": FLOOD_COLOR,
        "fill-opacity": 0.5,
        "fill-outline-color": FLOOD_OUTLINE,
      },
    },
    layerAnchor(map),
  );
}

export function setFloodplainVisible(map, visible) {
  if (!map.getLayer(FLOODPLAIN_LAYER_ID)) return;
  map.setLayoutProperty(FLOODPLAIN_LAYER_ID, "visibility", visible ? "visible" : "none");
}

function layerAnchor(map) {
  const layers = map.getStyle()?.layers || [];
  if (layers.some((layer) => layer.id === "building")) return "building";
  const firstSymbol = layers.find((layer) => layer.type === "symbol");
  return firstSymbol?.id;
}
