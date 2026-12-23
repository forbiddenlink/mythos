import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EgyptianUnitPage from "@/app/teachers/egyptian-gods-afterlife/page";
import GreekVsNorseUnitPage from "@/app/teachers/greek-vs-norse/page";
import TermsOfServicePage from "@/app/terms/page";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/terms",
}));

describe("classroom unit permission", () => {
  it.each([
    ["Greek vs Norse", GreekVsNorseUnitPage],
    ["Egyptian", EgyptianUnitPage],
  ])("%s unit states its permission and links to the terms", (_, Page) => {
    render(<Page />);
    expect(
      screen.getByText(/Free for non-commercial educational use/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "classroom terms" }),
    ).toHaveAttribute("href", "/terms#classroom-units");
  });

  it("terms page has the section the units link to", () => {
    const { container } = render(<TermsOfServicePage />);
    expect(container.querySelector("#classroom-units")).toHaveTextContent(
      /replaces the Use License above for those two units/,
    );
  });
});
