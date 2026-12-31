"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { MapPoint } from "@/lib/myth-map";

export interface MapAnswer {
  name: string;
  place: MapPoint;
  guess: MapPoint;
}

interface MythMapCanvasProps {
  /** The pin being placed, or null before the first click. */
  pin: MapPoint | null;
  /** Answers to show. While this is empty the map accepts a pin. */
  answers: readonly MapAnswer[];
  onPin: (point: MapPoint) => void;
  onConfirm: () => void;
}

interface WorldOutline {
  land: GeoJSON.MultiPolygon;
  lakes: GeoJSON.MultiPolygon;
  borders: GeoJSON.MultiLineString;
}

const OUTLINE_URL = "/maps/world-outline.json";
const WORLD = L.latLngBounds([-58, -180], [80, 180]);
/** The outline is 1:50m; closer than this the coast looks blocky. */
const MAX_ZOOM = 7;
/** Longer than Leaflet's 250 ms zoom transition. */
const TEARDOWN_MS = 500;
const PIN_STEP_PX = 12;
const PIN_BIG_STEP_PX = 72;

/** The world is drawn once, so a point past its edge stops at the edge. */
function clampToWorld({ lat, lng }: MapPoint): MapPoint {
  return {
    lat: Math.max(WORLD.getSouth(), Math.min(WORLD.getNorth(), lat)),
    lng: Math.max(-180, Math.min(180, lng)),
  };
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const GUESS_PIN =
  "size-5 rounded-full border-2 border-midnight bg-gold shadow-[0_0_0_2px_var(--parchment)]";
const PLACE_PIN =
  "size-5 rotate-45 border-2 border-parchment bg-midnight shadow-[0_0_0_2px_var(--gold)]";

function pinIcon(className: string): L.DivIcon {
  const dot = document.createElement("div");
  dot.className = className;
  return L.divIcon({ html: dot, className: "", iconSize: [20, 20] });
}

function describePoint({ lat, lng }: MapPoint): string {
  const ns = `${Math.abs(Math.round(lat))}° ${lat >= 0 ? "north" : "south"}`;
  const ew = `${Math.abs(Math.round(lng))}° ${lng >= 0 ? "east" : "west"}`;
  return `${ns}, ${ew}`;
}

export function MythMapCanvas({
  pin,
  answers,
  onPin,
  onConfirm,
}: MythMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const zooming = useRef(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const guessing = answers.length === 0;

  // The Leaflet click handler outlives a render, so it reads the latest props.
  const latest = useRef({ guessing, onPin });
  useEffect(() => {
    latest.current = { guessing, onPin };
  });

  useEffect(() => {
    if (!containerRef.current) return;
    const stage = document.createElement("div");
    stage.className = "size-full";
    // Beats Leaflet's own grey container background.
    stage.style.background = "transparent";
    containerRef.current.append(stage);
    const animate = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    const map = L.map(stage, {
      zoomSnap: 0.25,
      maxZoom: MAX_ZOOM,
      maxBounds: WORLD.pad(0.1),
      maxBoundsViscosity: 1,
      // Arrow keys move the pin instead of the map; see handleKeyDown.
      keyboard: false,
      attributionControl: false,
      renderer: L.canvas({ padding: 0.5 }),
      zoomAnimation: animate,
      fadeAnimation: animate,
      markerZoomAnimation: animate,
      inertia: animate,
    });
    mapRef.current = map;
    zooming.current = false;
    map.on("zoomanim", () => {
      zooming.current = true;
    });
    map.on("zoomend", () => {
      zooming.current = false;
    });
    const fitWorld = () => {
      map.setMinZoom(0);
      map.setMinZoom(map.getBoundsZoom(WORLD));
    };
    fitWorld();
    map.fitBounds(WORLD, { animate: false });
    map.on("resize", fitWorld);
    map.on("click", (event) => {
      if (!latest.current.guessing) return;
      latest.current.onPin(clampToWorld(event.latlng));
    });
    return () => {
      map.stop();
      stage.remove();
      // Leaflet 1.9 cannot cancel a queued canvas redraw or a running zoom, and
      // both throw on a removed map. Let them finish on the detached one.
      setTimeout(() => map.remove(), TEARDOWN_MS);
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(OUTLINE_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<WorldOutline>;
      })
      .then((outline) => {
        const map = mapRef.current;
        if (!map || controller.signal.aborted) return;
        const token = (name: string) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue(name)
            .trim();
        const sea = token("--midnight");
        const layer = (shape: GeoJSON.Geometry, style: L.PathOptions) =>
          L.geoJSON(shape, {
            interactive: false,
            style: { weight: 0, fillOpacity: 1, ...style },
          })
            .addTo(map)
            .bringToBack();
        // Back to front: restored answers may already be on the map.
        layer(outline.borders, { color: sea, weight: 0.75, opacity: 0.35 });
        layer(outline.lakes, { fillColor: sea });
        layer(outline.land, { fillColor: token("--parchment-dark") });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !guessing || !pin) return;
    const marker = L.marker([pin.lat, pin.lng], {
      icon: pinIcon(GUESS_PIN),
      interactive: false,
      keyboard: false,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [pin, guessing]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // Leaflet drops a new zoom while one is running, so wait for that one.
    const fit = (bounds: L.LatLngBounds, options?: L.FitBoundsOptions) => {
      const run = () => map.fitBounds(bounds, options);
      if (!zooming.current) {
        run();
        return () => {};
      }
      map.once("zoomend", run);
      return () => {
        map.off("zoomend", run);
      };
    };
    if (answers.length === 0) return fit(WORLD);
    const group = L.featureGroup();
    for (const { name, place, guess } of answers) {
      const line: L.LatLngTuple[] = [
        [guess.lat, guess.lng],
        [place.lat, place.lng],
      ];
      const gold = getComputedStyle(document.documentElement)
        .getPropertyValue("--gold-dark")
        .trim();
      L.polyline(line, {
        color: gold,
        weight: 2,
        dashArray: "6 6",
        interactive: false,
      }).addTo(group);
      const options = { interactive: false, keyboard: false };
      L.marker(line[0], { ...options, icon: pinIcon(GUESS_PIN) }).addTo(group);
      L.marker(line[1], { ...options, icon: pinIcon(PLACE_PIN) })
        .bindTooltip(name, { permanent: true, direction: "top", offset: [0, -12] })
        .addTo(group);
    }
    group.addTo(map);
    const cancelFit = fit(group.getBounds(), { padding: [48, 48], maxZoom: 5 });
    return () => {
      cancelFit();
      group.remove();
    };
  }, [answers]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const map = mapRef.current;
    if (!map || event.target !== containerRef.current) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "+" || event.key === "=") {
      if (pin && guessing) map.setZoomAround([pin.lat, pin.lng], map.getZoom() + 1);
      else map.zoomIn();
      return;
    }
    if (event.key === "-") {
      map.zoomOut();
      return;
    }
    if (!guessing) return;
    if (event.key === "Enter" && pin) {
      event.preventDefault();
      onConfirm();
      return;
    }
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? PIN_BIG_STEP_PX : PIN_STEP_PX;
    const from = pin
      ? map.latLngToContainerPoint([pin.lat, pin.lng])
      : map.getSize().divideBy(2);
    const to = map.containerPointToLatLng(
      from.add([arrow[0] * step, arrow[1] * step]),
    );
    const next = clampToWorld(to);
    onPin(next);
    map.panInside([next.lat, next.lng], { padding: [40, 40] });
  };

  return (
    <div className="relative">
      <div
        ref={containerRef}
        role="application"
        tabIndex={0}
        aria-label="World map without labels"
        aria-describedby="myth-map-keys"
        onKeyDown={handleKeyDown}
        style={{ background: "var(--midnight)" }}
        className="isolate h-80 w-full cursor-crosshair overflow-hidden rounded-lg border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:h-[60svh]"
      />
      <p id="myth-map-keys" className="sr-only">
        Arrow keys move your pin, with Shift for bigger steps. Plus and minus
        zoom. Enter confirms your guess.
      </p>
      <p role="status" className="sr-only">
        {guessing && pin ? `Pin at ${describePoint(pin)}` : ""}
      </p>
      {failed ? (
        <div
          role="alert"
          className="absolute inset-0 z-1000 flex flex-col items-center justify-center gap-3 rounded-lg bg-card text-foreground"
        >
          <p>The map did not load.</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
            className="min-h-11 text-gold-text underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}
