/** The confirm token encodes the subscriber's email, so it never leaves the browser. */
const CONFIRM_QUERY = /(\/newsletter\/confirm)\?[^\s#]*/g;

const SECTIONS = ["properties", "$set", "$set_once"] as const;

type RedactableEvent = Partial<
  Record<(typeof SECTIONS)[number], Record<string, unknown> | undefined>
>;

/**
 * Heatmap points are grouped under the page URL as an object key. Two confirm pages become
 * one once their queries are gone, so both sets of points are kept.
 */
function redactHeatmap(data: object): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [url, points] of Object.entries(data)) {
    const page = url.replace(CONFIRM_QUERY, "$1");
    const existing = redacted[page];
    redacted[page] =
      Array.isArray(existing) && Array.isArray(points)
        ? [...existing, ...points]
        : points;
  }
  return redacted;
}

/** PostHog `before_send`: strip the query from confirm URLs in every URL field. */
export function redactConfirmToken<Event extends RedactableEvent>(
  event: Event | null,
): Event | null {
  if (!event) return event;
  for (const section of SECTIONS) {
    const fields = event[section];
    if (!fields) continue;
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === "string") {
        fields[key] = value.replace(CONFIRM_QUERY, "$1");
      } else if (
        key === "$heatmap_data" &&
        value &&
        typeof value === "object"
      ) {
        fields[key] = redactHeatmap(value);
      }
    }
  }
  return event;
}
