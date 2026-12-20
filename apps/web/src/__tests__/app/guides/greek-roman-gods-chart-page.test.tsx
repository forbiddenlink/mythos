import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/guides/greek-roman-gods-chart",
}));

import { PrintChartButton } from "@/components/guides/PrintChartButton";
import GreekRomanGodsChartGuide, {
  metadata,
} from "@/app/guides/greek-roman-gods-chart/page";

describe("/guides/greek-roman-gods-chart", () => {
  it("keeps the meta description short and says the chart is printable", () => {
    const description = String(metadata.description);
    expect(description.length).toBeLessThanOrEqual(155);
    expect(description).toMatch(/printable/i);
  });

  it("provides a named, focusable table region with scroll instructions", () => {
    render(<GreekRomanGodsChartGuide />);
    const chart = screen.getByRole("region", {
      name: "Greek and Roman gods chart",
    });
    expect(chart).toHaveAttribute("tabindex", "0");
    expect(chart).toHaveAccessibleDescription(
      "Scroll sideways to see every column.",
    );
    expect(chart.querySelector("table")).toBeInTheDocument();
  });

  it("prints the page from the button", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<PrintChartButton kind="gods-chart" />);
    fireEvent.click(screen.getByRole("button", { name: "Print this chart" }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });
});
