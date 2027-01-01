import { cleanup, render } from "@testing-library/react";
import L from "leaflet";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MythMapCanvas } from "@/components/games/MythMapCanvas";

describe("MythMapCanvas clicks", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps a click past the map edge on the same side", () => {
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    const create = vi.spyOn(L, "map");
    const onPin = vi.fn();
    render(
      <MythMapCanvas pin={null} answers={[]} onPin={onPin} onConfirm={vi.fn()} />,
    );
    const map = create.mock.results[0].value as L.Map;
    map.fire("click", { latlng: L.latLng(10, 198.4) });
    map.fire("click", { latlng: L.latLng(-70, -190) });
    expect(onPin.mock.calls).toEqual([
      [{ lat: 10, lng: 180 }],
      [{ lat: -58, lng: -180 }],
    ]);
  });
});
