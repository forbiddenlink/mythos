import { readJsonBody } from "@/lib/http/read-json-body";

/**
 * CSP violation sink. The Reporting-Endpoints header (next.config.ts) and the
 * `report-to` directive (src/lib/csp.ts) send browser reports here. Reports
 * are acknowledged and discarded: forwarding them to Sentry cost about 130
 * events a month (MYTHOS-T), almost all browser or extension noise. The body
 * is still size-capped and parsed so a bad client gets the same status codes.
 */

const MAX_BODY_BYTES = 16 * 1024;

export async function POST(request: Request): Promise<Response> {
  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return new Response(null, {
      status: body.reason === "too_large" ? 413 : 400,
    });
  }
  return new Response(null, { status: 204 });
}
