// Local metric plane for georeferencing.
//
// Choice: an equirectangular projection centred on the control points'
// centroid. x = east metres, y = north metres. At city scale (a few km) the
// scale error is a fraction of a percent, and a linear-in-latitude part of it
// is absorbed by affine and polynomial fits anyway. That is far below the
// accuracy of hand-placed control points on a historical map, and it keeps
// the maths free of projection libraries. It is NOT suitable for maps that
// span hundreds of kilometres.

export interface LatLon {
  lat: number;
  lon: number;
}

export interface PlanePoint {
  /** Metres east of the origin. */
  x: number;
  /** Metres north of the origin. */
  y: number;
}

/** Mean Earth radius (IUGG), metres. */
export const EARTH_RADIUS_M = 6371008.8;

const DEG = Math.PI / 180;

export interface LocalPlane {
  origin: LatLon;
  toPlane(p: LatLon): PlanePoint;
  toLatLon(p: PlanePoint): LatLon;
}

export function makeLocalPlane(origin: LatLon): LocalPlane {
  const kx = EARTH_RADIUS_M * Math.cos(origin.lat * DEG) * DEG;
  const ky = EARTH_RADIUS_M * DEG;
  return {
    origin: { ...origin },
    toPlane: (p) => ({ x: (p.lon - origin.lon) * kx, y: (p.lat - origin.lat) * ky }),
    toLatLon: (p) => ({ lat: origin.lat + p.y / ky, lon: origin.lon + p.x / kx }),
  };
}

/** Plain arithmetic centroid of lat/lon pairs (fine at city scale). */
export function centroid(points: readonly LatLon[]): LatLon {
  let lat = 0;
  let lon = 0;
  for (const p of points) {
    lat += p.lat;
    lon += p.lon;
  }
  return { lat: lat / points.length, lon: lon / points.length };
}
