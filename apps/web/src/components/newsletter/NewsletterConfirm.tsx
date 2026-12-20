"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { sendCount } from "@/lib/analytics/daily-count-client";

type Status =
  | "idle"
  | "submitting"
  | "confirmed"
  | "expired"
  | "invalid"
  | "busy"
  | "error";

const MESSAGES: Partial<Record<Status, string>> = {
  confirmed:
    "You're subscribed. The digest is one email a week, and every email has an unsubscribe link.",
  expired: "This link has expired. Sign up again for a fresh link.",
  invalid: "This link is invalid. Sign up again for a fresh link.",
  busy: "We could not finish this confirmation. Check your inbox before requesting a fresh link.",
  error: "We could not confirm your subscription. Try again in a moment.",
};

/**
 * The confirm step is a button, not the page load: mail scanners open links
 * automatically, and only a person clicking here should subscribe an address.
 */
export function NewsletterConfirm({ token }: Readonly<{ token: string }>) {
  const [status, setStatus] = useState<Status>(token ? "idle" : "invalid");

  // The token encodes the email address; session replay and page history must
  // not keep it. `token` stays in state for the confirm request.
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  // Anonymous count of opened confirmation links, to compare with the number
  // confirmed. It carries no token and no address.
  useEffect(() => {
    if (token) sendCount({ step: "confirm-view" });
  }, [token]);

  const confirm = async () => {
    setStatus("submitting");
    try {
      const res = await fetch("/api/newsletter/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ token }),
      });
      if (res.ok) {
        setStatus("confirmed");
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { reason?: string };
      if (body.reason === "expired") setStatus("expired");
      else if (res.status === 400) setStatus("invalid");
      else if (res.status === 409 || res.status === 502) setStatus("busy");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  const message = MESSAGES[status];
  return (
    <div className="space-y-4">
      {status === "idle" || status === "submitting" || status === "error" ? (
        <Button
          type="button"
          onClick={confirm}
          disabled={status === "submitting"}
        >
          {status === "submitting"
            ? "Confirming…"
            : status === "error"
              ? "Try again"
              : "Confirm my subscription"}
        </Button>
      ) : null}
      <p role="status" aria-live="polite" className="type-reading">
        {message ?? ""}
      </p>
      {status === "expired" || status === "invalid" || status === "busy" ? (
        <Button asChild variant="outline">
          <Link href="/newsletter#newsletter-signup">
            Go to newsletter signup
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
