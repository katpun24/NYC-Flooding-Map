import "./styles.css";
import { getActiveDataset } from "./config/datasets.js";
import { FloodDataError } from "./data/errors.js";
import { clearFloodplainCache, loadFloodplain } from "./data/fetchFloodplain.js";
import { frameFloodplain } from "./map/camera.js";
import { addReliableBuildingExtrusions } from "./map/buildings.js";
import { createMap, mapIsSupported, whenMapReady } from "./map/createMap.js";
import { addFloodplainLayer, setFloodplainVisible } from "./map/floodplainLayer.js";
import { wireGuide } from "./ui/guide.js";
import { hideStatus, setStatusDetail, showStatus } from "./ui/status.js";

const dataset = getActiveDataset();
const statusEl = document.getElementById("map-status");
const toggleEl = document.getElementById("overlay-toggle");
const resetEl = document.getElementById("reset-view");
const summaryEl = document.getElementById("load-summary");

let framedBounds = null;
let overlayOn = true;
let loadGeneration = 0;

wireGuide();
wireActions();

try {
  start();
} catch (error) {
  console.error(error);
  showStatus(statusEl, "basemap", "The map could not start in this browser.");
}

function start() {
  if (!mapIsSupported()) {
    showStatus(
      statusEl,
      "unsupported",
      "This browser cannot draw the map because WebGL is unavailable.",
    );
    return;
  }

  const map = createMap(document.getElementById("map"));
  toggleEl.addEventListener("change", () => {
    overlayOn = toggleEl.checked;
    setFloodplainVisible(map, overlayOn);
  });
  resetEl.addEventListener("click", () => {
    if (framedBounds) frameFloodplain(map, framedBounds);
  });
  statusEl.addEventListener("click", (event) => {
    if (event.target.closest("[data-retry]")) {
      clearFloodplainCache(dataset.id);
      void loadMap(map);
    }
  });
  void loadMap(map);
}

function wireActions() {
  toggleEl.disabled = true;
  resetEl.disabled = true;
}

async function loadMap(map) {
  const generation = ++loadGeneration;
  toggleEl.disabled = true;
  resetEl.disabled = true;
  framedBounds = null;
  if (summaryEl) summaryEl.textContent = "";
  showStatus(statusEl, "loading", "Loading the 2080s floodplain from NYC Open Data.");

  const dataPromise = loadFloodplain(dataset, {
    onProgress({ endpoint, fraction }) {
      const percent = typeof fraction === "number" ? ` ${Math.round(fraction * 100)}%.` : "";
      setStatusDetail(
        statusEl,
        `Loading the 2080s floodplain from the ${endpoint} endpoint.${percent}`,
      );
    },
  });

  let floodplain;
  try {
    floodplain = await dataPromise;
  } catch (error) {
    if (generation !== loadGeneration) return;
    console.error(error);
    const kind = error instanceof FloodDataError ? error.kind : "network";
    showStatus(statusEl, kind, error.message || "The floodplain could not be loaded.");
    return;
  }

  if (generation !== loadGeneration) return;

  try {
    await whenMapReady(map);
  } catch (error) {
    if (generation !== loadGeneration) return;
    console.error(error);
    showStatus(statusEl, "basemap", error.message || "The basemap did not load.");
    return;
  }

  if (generation !== loadGeneration) return;

  map.resize();
  addFloodplainLayer(map, floodplain.featureCollection);
  setFloodplainVisible(map, overlayOn);
  toggleEl.checked = overlayOn;
  toggleEl.disabled = false;
  addReliableBuildingExtrusions(map);

  framedBounds = floodplain.bounds;
  frameFloodplain(map, framedBounds);
  resetEl.disabled = false;
  writeSummary(floodplain);
  hideStatus(statusEl);
}

function writeSummary(floodplain) {
  if (!summaryEl) return;
  const when = floodplain.publishedAt ? ` Feature timestamp: ${floodplain.publishedAt}.` : "";
  summaryEl.textContent = `Loaded from the live ${floodplain.endpointLabel} endpoint. ${floodplain.polygonCount.toLocaleString("en-US")} polygons and ${floodplain.vertexCount.toLocaleString("en-US")} coordinate positions were checked, then the camera was fitted to their bounds.${when}`;
}
