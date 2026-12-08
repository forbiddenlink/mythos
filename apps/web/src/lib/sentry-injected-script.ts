/**
 * True when every stack frame in the event comes from `app:///<path>` outside
 * `app:///_next/`. Our bundles load from `/_next/`, so frames elsewhere under
 * `app:///` belong to scripts injected into the page HTML (iOS in-app browsers,
 * extensions). The served HTML has no newlines, yet MYTHOS-18 and MYTHOS-19
 * report lines 235 and 508 of `app:///stories`. Events with no stack trace are
 * never matched.
 */
const INJECTED_PREFIX = "app:///";
const FIRST_PARTY_PREFIX = "app:///_next/";

interface FrameLike {
  filename?: unknown;
}

function framesOf(event: unknown): FrameLike[] {
  const values = (event as { exception?: { values?: unknown } } | null)
    ?.exception?.values;
  if (!Array.isArray(values)) return [];
  return values.flatMap((v) => {
    const frames = (v as { stacktrace?: { frames?: unknown } } | null)
      ?.stacktrace?.frames;
    return Array.isArray(frames) ? (frames as FrameLike[]) : [];
  });
}

export function isInjectedScriptEvent(event: unknown): boolean {
  const frames = framesOf(event);
  if (frames.length === 0) return false;
  return frames.every(
    (f) =>
      typeof f?.filename === "string" &&
      f.filename.startsWith(INJECTED_PREFIX) &&
      !f.filename.startsWith(FIRST_PARTY_PREFIX),
  );
}
