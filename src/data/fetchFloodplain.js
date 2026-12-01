import { FloodDataError } from "./errors.js";
import { validateFloodplain } from "./validateGeometry.js";

const successCache = new Map();
const inflight = new Map();

export function clearFloodplainCache(datasetId) {
  successCache.delete(datasetId);
  inflight.delete(datasetId);
}

export function loadFloodplain(dataset, { onProgress } = {}) {
  const cached = successCache.get(dataset.id);
  if (cached) return Promise.resolve(cached);

  const pending = inflight.get(dataset.id);
  if (pending) return pending;

  const request = retrieve(dataset, onProgress)
    .then((result) => {
      successCache.set(dataset.id, result);
      inflight.delete(dataset.id);
      return result;
    })
    .catch((error) => {
      inflight.delete(dataset.id);
      throw error;
    });

  inflight.set(dataset.id, request);
  return request;
}

async function retrieve(dataset, onProgress) {
  const endpoints = [
    { label: "GeoJSON", url: dataset.geojsonUrl },
    { label: "JSON", url: dataset.jsonUrl },
  ];
  const failures = [];

  for (const endpoint of endpoints) {
    onProgress?.({ endpoint: endpoint.label, fraction: null });
    try {
      const payload = await fetchJson(endpoint.url, (fraction) => {
        onProgress?.({ endpoint: endpoint.label, fraction });
      });
      const validated = validateFloodplain(payload);
      return {
        ...validated,
        endpointLabel: endpoint.label,
        endpointUrl: endpoint.url,
      };
    } catch (error) {
      failures.push(
        error instanceof FloodDataError
          ? error
          : new FloodDataError("network", "The floodplain request failed."),
      );
    }
  }

  throw combineFailures(failures, endpoints);
}

async function fetchJson(url, onFraction) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new FloodDataError("network", "The download timed out before the floodplain arrived.");
    }
    throw new FloodDataError("network", "The floodplain request failed before a response arrived.");
  }

  if (!response.ok) {
    throw new FloodDataError("network", `The data service returned HTTP ${response.status}.`);
  }

  const text = await readBody(response, onFraction);
  try {
    return JSON.parse(text);
  } catch {
    throw new FloodDataError("parse", "The response was not valid JSON.");
  }
}

async function readBody(response, onFraction) {
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body || !total) {
    onFraction?.(null);
    return response.text();
  }

  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onFraction?.(Math.min(0.99, received / total));
  }
  onFraction?.(1);

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder().decode(bytes);
}

function combineFailures(failures, endpoints) {
  const kind = failures.some((error) => error.kind === "parse")
    ? "parse"
    : failures.some((error) => error.kind === "empty")
      ? "empty"
      : "network";
  const lead =
    kind === "network"
      ? "The floodplain could not be downloaded."
      : kind === "empty"
        ? "The dataset did not include floodplain geometry."
        : "The floodplain file could not be used.";
  const detail = failures
    .map((error, index) => `${endpoints[index].label}: ${error.message}`)
    .join(" ");
  return new FloodDataError(kind, `${lead} ${detail}`);
}
