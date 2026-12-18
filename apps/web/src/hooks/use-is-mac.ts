"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Apple platform check for shortcut hints. `null` until mounted, to match SSR. */
export function useIsMac(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent),
    () => null,
  );
}
