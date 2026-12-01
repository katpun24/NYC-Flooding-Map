import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

const DATASET_ABOUT =
  "https://data.cityofnewyork.us/Environment/Sea-Level-Rise-Maps-2080s-100-year-Floodplain-/ek8y-fsqz/about_data";

export function mapIsSupported() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function createMap(container) {
  const map = new maplibregl.Map({
    container,
    style: BASEMAP_STYLE,
    center: [-73.97, 40.7],
    zoom: 9.7,
    bearing: -16,
    pitch: 48,
    maxPitch: 68,
    minZoom: 8,
    maxZoom: 18,
    attributionControl: false,
    fadeDuration: 0,
  });

  map.addControl(
    new maplibregl.NavigationControl({
      visualizePitch: true,
      showCompass: true,
      showZoom: true,
    }),
    "top-right",
  );

  map.addControl(
    new maplibregl.AttributionControl({
      compact: true,
      customAttribution: `<a href="${DATASET_ABOUT}" target="_blank" rel="noopener noreferrer">Floodplain: NYC Open Data</a>`,
    }),
    "bottom-right",
  );

  map.dragRotate.enable();
  map.touchZoomRotate.enableRotation();
  return map;
}

export function whenMapReady(map) {
  if (map.isStyleLoaded()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      map.off("load", onLoad);
      reject(new Error("The basemap did not finish loading, so the floodplain was not drawn."));
    }, 25000);
    const onLoad = () => {
      window.clearTimeout(timer);
      resolve();
    };
    map.once("load", onLoad);
  });
}
