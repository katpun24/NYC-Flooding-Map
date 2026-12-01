import { FloodDataError } from "./errors.js";

/**
 * NYC coastal window used only as a safety check. The live 2080s layer falls
 * inside it when longitude is first. A swapped axis order would miss it.
 * Coordinates are never reordered to force a fit.
 */
const NYC_WINDOW = {
  minLon: -74.4,
  maxLon: -73.6,
  minLat: 40.4,
  maxLat: 41.0,
};

export function validateFloodplain(payload) {
  assertSupportedCrs(payload);
  const featureCollection = toFeatureCollection(payload);
  if (featureCollection.features.length === 0) {
    throw new FloodDataError("empty", "The dataset returned no features.");
  }

  const bounds = {
    minLon: Infinity,
    minLat: Infinity,
    maxLon: -Infinity,
    maxLat: -Infinity,
  };
  let vertexCount = 0;
  let polygonCount = 0;
  const publishedDates = new Set();

  for (const feature of featureCollection.features) {
    const geometry = feature.geometry;
    if (!geometry) {
      throw new FloodDataError("parse", "A feature is missing geometry.");
    }
    const parts = polygonParts(geometry);
    if (parts.length === 0) {
      throw new FloodDataError("empty", "The dataset geometry has no polygons.");
    }
    for (const rings of parts) {
      if (!Array.isArray(rings) || rings.length === 0) {
        throw new FloodDataError("parse", "A polygon has no rings.");
      }
      polygonCount += 1;
      for (const ring of rings) {
        vertexCount += consumeRing(ring, bounds);
      }
    }
    const published = readPublishedAt(feature.properties);
    if (published) publishedDates.add(published);
  }

  if (!Number.isFinite(bounds.minLon) || vertexCount === 0) {
    throw new FloodDataError("empty", "The dataset returned no floodplain coordinates.");
  }

  assertInsideNewYork(bounds);

  return {
    featureCollection: stripInternalProperties(featureCollection),
    bounds,
    vertexCount,
    polygonCount,
    publishedAt: publishedDates.size === 1 ? [...publishedDates][0] : null,
  };
}

function assertSupportedCrs(payload) {
  const crs = payload && typeof payload === "object" ? payload.crs : undefined;
  if (!crs) return;
  const name = JSON.stringify(crs);
  if (/CRS84/i.test(name)) return;
  throw new FloodDataError(
    "parse",
    "The file declares a coordinate reference system this map does not transform, so the geometry was not drawn.",
  );
}

function toFeatureCollection(payload) {
  if (Array.isArray(payload)) {
    return {
      type: "FeatureCollection",
      features: payload.map((row) => featureFromRow(row)),
    };
  }
  if (!payload || typeof payload !== "object") {
    throw new FloodDataError("parse", "The response was not JSON geometry.");
  }
  if (payload.type === "FeatureCollection") {
    if (!Array.isArray(payload.features)) {
      throw new FloodDataError("parse", "The FeatureCollection did not include a features list.");
    }
    return {
      type: "FeatureCollection",
      features: payload.features.map((feature) => normalizeFeature(feature)),
    };
  }
  if (payload.type === "Feature") {
    return { type: "FeatureCollection", features: [normalizeFeature(payload)] };
  }
  if (payload.type === "Polygon" || payload.type === "MultiPolygon") {
    return {
      type: "FeatureCollection",
      features: [{ type: "Feature", properties: {}, geometry: payload }],
    };
  }
  throw new FloodDataError(
    "parse",
    "The response was not a FeatureCollection, Feature, Polygon, MultiPolygon, or a list of rows with geometry.",
  );
}

function featureFromRow(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) {
    throw new FloodDataError("parse", "A JSON row was not an object.");
  }
  const geometry = parseGeometryValue(row.the_geom ?? row.geometry);
  if (!geometry) {
    throw new FloodDataError("parse", "A JSON row did not include geometry.");
  }
  return normalizeFeature({
    type: "Feature",
    properties: row,
    geometry,
  });
}

function normalizeFeature(feature) {
  if (!feature || feature.type !== "Feature" || !feature.geometry) {
    throw new FloodDataError("parse", "A feature was missing its geometry object.");
  }
  const geometry = parseGeometryValue(feature.geometry);
  if (!geometry || (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")) {
    throw new FloodDataError(
      "parse",
      `Unsupported geometry type: ${geometry?.type || "unknown"}.`,
    );
  }
  return {
    type: "Feature",
    properties: feature.properties && typeof feature.properties === "object" ? feature.properties : {},
    geometry,
  };
}

function parseGeometryValue(value) {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      throw new FloodDataError("parse", "A geometry string was not valid JSON.");
    }
  }
  return value;
}

function polygonParts(geometry) {
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") {
    if (!Array.isArray(geometry.coordinates)) {
      throw new FloodDataError("parse", "MultiPolygon coordinates were not a list.");
    }
    return geometry.coordinates;
  }
  throw new FloodDataError("parse", `Unsupported geometry type: ${geometry.type || "unknown"}.`);
}

function consumeRing(ring, bounds) {
  if (!Array.isArray(ring) || ring.length < 4) {
    throw new FloodDataError("parse", "A polygon ring has fewer than four positions.");
  }
  for (const position of ring) {
    if (!Array.isArray(position) || position.length < 2) {
      throw new FloodDataError("parse", "A coordinate is missing.");
    }
    const lon = position[0];
    const lat = position[1];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
      throw new FloodDataError("parse", "A coordinate is not a finite number.");
    }
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
      throw new FloodDataError("parse", "A coordinate falls outside longitude and latitude range.");
    }
    if (lon < bounds.minLon) bounds.minLon = lon;
    if (lat < bounds.minLat) bounds.minLat = lat;
    if (lon > bounds.maxLon) bounds.maxLon = lon;
    if (lat > bounds.maxLat) bounds.maxLat = lat;
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    throw new FloodDataError("parse", "A polygon ring is not closed.");
  }
  return ring.length;
}

function assertInsideNewYork(bounds) {
  const inside =
    bounds.minLon >= NYC_WINDOW.minLon &&
    bounds.maxLon <= NYC_WINDOW.maxLon &&
    bounds.minLat >= NYC_WINDOW.minLat &&
    bounds.maxLat <= NYC_WINDOW.maxLat;
  if (!inside) {
    throw new FloodDataError(
      "parse",
      "The geometry does not fall within New York City, so it was not drawn. Longitude and latitude were not swapped to force it onto the map.",
    );
  }
}

function readPublishedAt(properties) {
  const raw = properties?.[":created_at"] || properties?.created_at || null;
  if (typeof raw !== "string") return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "America/New_York",
  }).format(date);
}

function stripInternalProperties(featureCollection) {
  return {
    type: "FeatureCollection",
    features: featureCollection.features.map((feature) => {
      const id = feature.properties?.id;
      const properties = {};
      if (id != null && !String(id).startsWith(":")) properties.id = id;
      return {
        type: "Feature",
        properties,
        geometry: feature.geometry,
      };
    }),
  };
}
