import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import OneS2dPage from "@/app/fyugos/1s2d/page";
import { IzuzuEntryCard } from "@/components/guest/IzuzuEntryCard";
import * as engine from "@/lib/fyugos/1s2d/engine";
import { getExistingIzuzuSession } from "@/lib/guest-session";
import { mockRouterPush } from "./setup";

describe("1s2d embedded Fyugo interactive console", () => {
  it("establishes an izuzu guest session on entry and renders header, exit, and hidden code slots", () => {
    vi.spyOn(engine, "generateSecretCode").mockReturnValue("5234");
    const { container } = render(<OneS2dPage />);

    expect(screen.getByRole("heading", { level: 1, name: "1s2d" })).toBeInTheDocument();
    expect(screen.getByText("Decode the Code")).toBeInTheDocument();
    expect(screen.getByText("izuzu")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Exit Fyugo/i })).toHaveAttribute("href", "/games");

    const session = getExistingIzuzuSession();
    expect(session).not.toBeNull();
    expect(session?.displayName).toBe("izuzu");
    expect(session?.persistenceScope).toBe("session-only");

    // Secret code must never appear in rendered DOM while round is active.
    expect(container.innerHTML).not.toContain("5234");
    expect(screen.queryByText(/Bulls|Cows/i)).not.toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it("supports guest entry CTA Go as izuzu and navigates to 1s2d", () => {
    render(<IzuzuEntryCard />);

    expect(screen.getByText("No login need, just go and have fun")).toBeInTheDocument();
    expect(screen.getAllByText("👻").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Go as izuzu/i }));

    expect(getExistingIzuzuSession()?.displayName).toBe("izuzu");
    expect(mockRouterPush).toHaveBeenCalledWith("/fyugos/1s2d");
  });

  it("rejects invalid guesses, logs valid S/D clues chronologically, reveals secret on win, and resets on New Round", () => {
    const codeSpy = vi
      .spyOn(engine, "generateSecretCode")
      .mockReturnValueOnce("5234")
      .mockReturnValueOnce("0912");

    const { container } = render(<OneS2dPage />);
    const input = screen.getByLabelText(/Enter Guess/i);
    const decodeButton = screen.getByRole("button", { name: /^Decode$/i });

    expect(decodeButton).toBeDisabled();

    // Repeated digit invalid feedback
    fireEvent.change(input, { target: { value: "1123" } });
    expect(decodeButton).toBeDisabled();
    expect(screen.getByText(/Repeated digits are not allowed/i)).toBeInTheDocument();
    expect(screen.getByText("Attempts: 0")).toBeInTheDocument();

    // Invalid letter in numeric mode
    fireEvent.change(input, { target: { value: "12a4" } });
    expect(decodeButton).toBeDisabled();
    expect(screen.getByText(/numeric difficulties accept digits 0–9 only/i)).toBeInTheDocument();

    // Valid guess #1 -> 1S 1D
    fireEvent.change(input, { target: { value: "4631" } });
    expect(decodeButton).toBeEnabled();
    fireEvent.click(decodeButton);

    expect(screen.getByText("Attempts: 1")).toBeInTheDocument();
    expect((input as HTMLInputElement).value).toBe("");
    expect(container.innerHTML).not.toContain("5234");

    // Valid guess #2 -> 3S 0D
    fireEvent.change(input, { target: { value: "5231" } });
    fireEvent.click(decodeButton);
    expect(screen.getByText("Attempts: 2")).toBeInTheDocument();

    // Winning guess #3 -> 4S 0D
    fireEvent.change(input, { target: { value: "5234" } });
    fireEvent.click(decodeButton);

    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByText("4S 0D")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret code 5234")).toBeInTheDocument();
    expect(screen.getByText("Attempts: 3")).toBeInTheDocument();

    // Decoding trail preserves all 3 rows chronologically
    const trailList = screen.getByRole("list", { name: "Decoding trail attempts" });
    const rows = within(trailList).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText("#1")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("1 S")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("1 D")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("#3")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("4 S")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("0 D")).toBeInTheDocument();

    // New Round resets cleanly
    fireEvent.click(screen.getByRole("button", { name: /New Round/i }));
    expect(screen.queryByText("Code Decoded!")).not.toBeInTheDocument();
    expect(screen.getByText("Attempts: 0")).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("0912");
    expect(codeSpy).toHaveBeenCalledTimes(2);

    vi.restoreAllMocks();
  });

  it("supports God Mode uppercase normalization, indicator, and active-round confirmation", () => {
    vi.spyOn(engine, "generateSecretCode").mockImplementation((difficultyId) =>
      difficultyId === "god" ? "WXYZ" : "5234",
    );

    render(<OneS2dPage />);

    // Enter one guess on Easy so the round has active progress
    fireEvent.change(screen.getByLabelText(/Enter Guess/i), { target: { value: "4631" } });
    fireEvent.click(screen.getByRole("button", { name: /^Decode$/i }));
    expect(screen.getByText("Attempts: 1")).toBeInTheDocument();

    // Selecting God Mode during active round asks confirmation first
    fireEvent.click(screen.getByRole("button", { name: /God Mode/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByText(/Switch to God Mode\?/i)).toBeInTheDocument();

    // Cancel preserves active progress
    fireEvent.click(screen.getByRole("button", { name: /Keep Active Round/i }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("Attempts: 1")).toBeInTheDocument();

    // Confirm switches to God Mode
    fireEvent.click(screen.getByRole("button", { name: /God Mode/i }));
    fireEvent.click(screen.getByRole("button", { name: /Confirm New Round/i }));
    expect(screen.getByText(/GOD MODE ACTIVE · A–Z/i)).toBeInTheDocument();
    expect(screen.getByText("Attempts: 0")).toBeInTheDocument();

    // Lowercase input converts to uppercase and solves WXYZ
    const godInput = screen.getByLabelText(/Enter Guess/i) as HTMLInputElement;
    fireEvent.change(godInput, { target: { value: "wxyz" } });
    expect(godInput.value).toBe("WXYZ");
    fireEvent.click(screen.getByRole("button", { name: /^Decode$/i }));

    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret code WXYZ")).toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it("supports switching across 4–7 digit levels and interactive keypad entry", () => {
    vi.spyOn(engine, "generateSecretCode").mockImplementation((difficultyId) => {
      if (difficultyId === "medium") return "01234";
      if (difficultyId === "hard") return "012345";
      if (difficultyId === "expert") return "0123456";
      return "5234";
    });

    render(<OneS2dPage />);

    // Switch through 5, 6, and 7 digit difficulties cleanly when 0 attempts have been made
    fireEvent.click(screen.getByRole("button", { name: /Medium/i }));
    expect(screen.getByLabelText("Hidden secret code with 5 characters")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Hard/i }));
    expect(screen.getByLabelText("Hidden secret code with 6 characters")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Expert/i }));
    expect(screen.getByLabelText("Hidden secret code with 7 characters")).toBeInTheDocument();

    // Tap digits via the on-screen keypad (leading zero allowed) and verify duplicate key disables
    for (const digit of ["0", "1", "2", "3", "4", "5", "6"]) {
      const digitButton = screen.getByRole("button", { name: digit });
      fireEvent.click(digitButton);
      expect(digitButton).toBeDisabled();
    }

    fireEvent.click(screen.getByRole("button", { name: /^Decode$/i }));
    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByText("7S 0D")).toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
