"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/events";

interface PrintChartButtonProps {
  /** Short token naming what is printed, sent with the analytics event. */
  kind: string;
}

/** Opens the browser print dialog. Hidden on paper. */
export function PrintChartButton({ kind }: PrintChartButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        trackEvent("export_generated", { format: "print", kind });
        window.print();
      }}
      className="print:hidden"
    >
      <Printer aria-hidden="true" />
      Print this chart
    </Button>
  );
}
