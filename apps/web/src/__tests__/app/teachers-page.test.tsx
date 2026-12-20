import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/teachers" }));

import TeachersPage from "@/app/teachers/page";

describe("/teachers", () => {
  it("offers the weekly email after the resources, as an option", () => {
    render(<TeachersPage />);
    const form = screen.getByTestId("newsletter-teachers");
    expect(
      within(form).getByRole("heading", {
        level: 2,
        name: "One myth a week, by email",
      }),
    ).toBeVisible();
    expect(
      within(form).getByText(/separate from the worksheets/),
    ).toBeVisible();
    expect(within(form).getByRole("checkbox")).not.toBeChecked();

    // Below every resource section, so the free material comes first.
    const lastSection = screen.getByRole("heading", { name: "Study guides" });
    expect(
      lastSection.compareDocumentPosition(form) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("places both full lessons before the worksheet catalog", () => {
    render(<TeachersPage />);
    const units = screen.getByRole("region", { name: "Lesson units" });
    const worksheets = screen.getByRole("region", {
      name: "Printable worksheets",
    });

    expect(
      within(units).getByRole("link", { name: "Greek vs Norse mythology" }),
    ).toHaveAttribute("href", "/teachers/greek-vs-norse");
    expect(
      within(units).getByRole("link", {
        name: "Egyptian gods and the afterlife",
      }),
    ).toHaveAttribute("href", "/teachers/egyptian-gods-afterlife");
    expect(
      units.compareDocumentPosition(worksheets) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
