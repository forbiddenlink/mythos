/**
 * Builds public/maps/world-outline.json, the unlabelled map behind /games/myth-map.
 *
 * Source: Natural Earth 1:50m (public domain), geojson/ in
 * github.com/nvkelso/natural-earth-vector v5.1.2. Download ne_50m_land,
 * ne_50m_lakes and ne_50m_admin_0_boundary_lines_land, then run
 *   node scripts/build-world-outline.mjs <folder with the three files>
 *
 * Antarctica is left out: no myth in the game is set there.
 * Disputed boundaries are left out: the lines are only there for orientation.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Pass the folder that holds the Natural Earth files");

const read = (name) =>
  JSON.parse(readFileSync(join(dir, `${name}.geojson`), "utf8")).features;

/** Smallest step kept between two points, in degrees (about 4 km). */
const STEP = 0.04;
/** Smaller lakes are clutter at the zoom levels the game allows. */
const MIN_LAKE_DEGREES = 0.8;

/** Thins a line and rounds it to two decimals, keeping both ends. */
const round = (line) => {
  const out = [];
  line.forEach(([x, y], i) => {
    const last = out.at(-1);
    const isEnd = i === line.length - 1;
    if (!last || isEnd || Math.hypot(x - last[0], y - last[1]) >= STEP) {
      out.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    }
  });
  return out;
};

const isLargeLake = ({ geometry }) => {
  const xs = geometry.coordinates.flat(Infinity).filter((_, i) => i % 2 === 0);
  return Math.max(...xs) - Math.min(...xs) >= MIN_LAKE_DEGREES;
};

const polygons = (features) =>
  features
    .flatMap(({ geometry }) =>
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.coordinates,
    )
    .map((rings) => rings.map(round).filter((ring) => ring.length > 3))
    .filter((rings) => rings.length > 0);

const lines = (features) =>
  features
    .flatMap(({ geometry }) =>
      geometry.type === "LineString"
        ? [geometry.coordinates]
        : geometry.coordinates,
    )
    .map(round)
    .filter((line) => line.length > 1);

const outline = {
  land: { type: "MultiPolygon", coordinates: polygons(read("ne_50m_land")).filter(([outer]) =>
      outer.some(([, lat]) => lat > -60),
    ) },
  lakes: {
    type: "MultiPolygon",
    coordinates: polygons(
      read("ne_50m_lakes").filter(isLargeLake),
    ),
  },
  borders: {
    type: "MultiLineString",
    coordinates: lines(
      read("ne_50m_admin_0_boundary_lines_land").filter((f) =>
        /^International boundary/i.test(
          f.properties.FEATURECLA ?? f.properties.featurecla,
        ),
      ),
    ),
  },
};

writeFileSync("public/maps/world-outline.json", JSON.stringify(outline));
