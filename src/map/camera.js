const FRAMED_PITCH = 42;
const FRAMED_BEARING = -16;

export function frameFloodplain(map, bounds) {
  const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
  // Fit flat first. Applying a strong pitch inside fitBounds pushes the far
  // edge of the floodplain off the top of the view.
  map.fitBounds(
    [
      [bounds.minLon, bounds.minLat],
      [bounds.maxLon, bounds.maxLat],
    ],
    {
      padding: paddingForControls(),
      pitch: 0,
      bearing: 0,
      maxZoom: 12,
      duration: 0,
    },
  );
  map.easeTo({
    center: map.getCenter(),
    zoom: Math.max(map.getZoom() - 0.45, 9),
    bearing: FRAMED_BEARING,
    pitch: FRAMED_PITCH,
    duration,
    essential: true,
  });
}

function paddingForControls() {
  const narrow = window.matchMedia("(max-width: 820px)").matches;
  return {
    top: narrow ? 78 : 72,
    right: narrow ? 56 : 72,
    bottom: narrow ? 128 : 120,
    left: narrow ? 24 : 36,
  };
}
