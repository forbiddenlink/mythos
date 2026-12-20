import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsletterConfirm } from "@/components/newsletter/NewsletterConfirm";

describe("NewsletterConfirm", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("removes the token from the address bar but can still confirm with it", async () => {
    // setup.js replaces window.location, so assert on the history call.
    const replaceState = vi.spyOn(window.history, "replaceState");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    render(<NewsletterConfirm token="abc.def" />);
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      window.location.pathname,
    );

    screen.getByRole("button", { name: "Confirm my subscription" }).click();
    await screen.findByText(/You're subscribed/);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      token: "abc.def",
    });
  });

  it("offers direct signup when the link is missing without submitting", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<NewsletterConfirm token="" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "This link is invalid.",
    );
    expect(
      screen.getByRole("link", { name: "Go to newsletter signup" }),
    ).toHaveAttribute("href", "/newsletter#newsletter-signup");
    expect(
      fetchMock.mock.calls.some(([url]) => url === "/api/newsletter/confirm"),
    ).toBe(false);
  });

  it("offers direct signup when a submitted link has expired", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation(async (url) =>
          url === "/api/newsletter/confirm"
            ? {
                ok: false,
                status: 400,
                json: async () => ({ reason: "expired" }),
              }
            : { ok: true },
        ),
    );

    render(<NewsletterConfirm token="abc.def" />);
    screen.getByRole("button", { name: "Confirm my subscription" }).click();

    expect(await screen.findByText(/link has expired/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Go to newsletter signup" }),
    ).toHaveAttribute("href", "/newsletter#newsletter-signup");
  });
});
