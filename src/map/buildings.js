/**
 * 3D building extrusions are intentionally not added.
 *
 * OpenFreeMap's free vector tiles include an OpenStreetMap building layer.
 * The fields exposed on that layer are colour, hide_3d, render_height, and
 * render_min_height. render_height is an approximated drawing height: it can
 * fall back when a recorded height is missing, and the tiles do not say which
 * values were measured. Extruding those numbers would present estimates as
 * surveyed building heights.
 *
 * Flat OpenStreetMap footprints remain visible in the basemap from zoom 12
 * so blocks stay readable. They are context, not flood depth.
 */
export function addReliableBuildingExtrusions(map) {
  const basemapHasBuildings = Boolean(map.getSource("openmaptiles"));
  return {
    added: false,
    basemapHasBuildings,
  };
}
