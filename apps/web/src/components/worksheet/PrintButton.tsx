"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The selected radio controls the answer-key visibility in print CSS. */
export function PrintButton({ label = "Print worksheet" }: { label?: string }) {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-2 print:hidden">
      <fieldset className="min-w-0">
        <legend className="type-meta text-muted-foreground">
          Print version
        </legend>
        <div className="flex flex-wrap gap-x-4">
          <label className="inline-flex min-h-11 items-center gap-2 type-ui">
            <input
              type="radio"
              name="worksheet-print-version"
              value="student"
              data-print-scope="student"
              className="accent-gold"
            />
            Student handout
          </label>
          <label className="inline-flex min-h-11 items-center gap-2 type-ui">
            <input
              type="radio"
              name="worksheet-print-version"
              value="complete"
              defaultChecked
              className="accent-gold"
            />
            With answer key
          </label>
        </div>
      </fieldset>
      <Button type="button" variant="gold" onClick={() => globalThis.print()}>
        <Printer aria-hidden="true" className="size-4" />
        {label}
      </Button>
    </div>
  );
}
