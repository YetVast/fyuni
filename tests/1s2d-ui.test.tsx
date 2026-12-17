import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OneS2dPage from "@/app/fyugos/1s2d/page";
import { getFyugoBySlug } from "@/data/fyugos";
import * as engine from "@/lib/fyugos/1s2d/engine";

function enterSequenceIntoBoxes(sequence: string) {
  const boxes = screen.getAllByRole("textbox");
  for (let index = 0; index < sequence.length; index += 1) {
    fireEvent.change(boxes[index]!, { target: { value: sequence[index]! } });
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("1s2d refined interface and gameplay", () => {
  it("renders centered title row, far-right Info popover, 4-mode dropdown, and idle timer without removed controls", () => {
    vi.spyOn(engine, "generateSecretCode").mockReturnValue("7391");
    const { container } = render(<OneS2dPage />);

    // Standardized YVS yellow centered title row with Indigo-Violet border
    const heading = screen.getByRole("heading", { level: 1, name: "1s2d" });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveClass("text-yetvast-yellow", "border-yetvast-indigo");
    expect(heading.closest("div")).toHaveClass("text-center");
    expect(screen.getByText("Decode the Code")).toBeInTheDocument();
    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    const statsBtn = screen.getByRole("button", { name: "Statistics" });
    expect(infoBtn).toHaveClass("justify-self-start");
    expect(statsBtn).toHaveClass("justify-self-end");
    expect(
      infoBtn.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      heading.compareDocumentPosition(statsBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Info button opens and closes instructions popover
    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    fireEvent.click(infoBtn);
    expect(screen.queryByText("How to Play")).not.toBeInTheDocument();

    // Removed controls must be absent
    expect(screen.queryByRole("link", { name: /Exit Fyugo/i })).not.toBeInTheDocument();
    expect(screen.queryByText("izuzu")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Mode:$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Attempts:/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Decode$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Digit Keypad/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Bulls|Cows/i)).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain("7391");

    // Difficulty dropdown has exact 4 options (no Expert)
    const difficultySelect = screen.getByLabelText("Difficulty") as HTMLSelectElement;
    expect(Array.from(difficultySelect.options).map((opt) => opt.text)).toEqual([
      "Easy — 4 digits",
      "Medium — 5 digits",
      "Hard — 6 digits",
      "God Mode — 7 letters",
    ]);

    expect(screen.getByRole("button", { name: "Reveal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restart" })).toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect(screen.getByText("Decode")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Decode" })).toHaveClass("flex-nowrap");
    expect(screen.getAllByRole("textbox")).toHaveLength(4);
  });

  it("uses the futuristic four-digit slot machine catalogue artwork", () => {
    const fyugo = getFyugoBySlug("1s2d");
    expect(fyugo?.artwork).toBe("/images/fyugos/1s2d.jpg");
    expect(fyugo?.artworkAlt).toMatch(/slot machine/i);
    expect(fyugo?.artworkAlt).toMatch(/4,\s*2,\s*5,\s*and\s*3/);
  });

  it("starts timer on first valid attempt, renders newest-first unsuccessful history, excludes winning guess, and supports Go Again", () => {
    vi.useFakeTimers();
    const codeSpy = vi
      .spyOn(engine, "generateSecretCode")
      .mockReturnValueOnce("5234")
      .mockReturnValueOnce("0912");

    render(<OneS2dPage />);

    // Timer remains idle before valid attempts and after invalid input
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();

    const boxes = screen.getAllByRole("textbox") as HTMLInputElement[];
    fireEvent.change(boxes[0]!, { target: { value: "a" } });
    expect(screen.getByText("Digits 0–9 only.")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();

    // First valid unsuccessful attempt (4631 -> 1S 1D) starts the timer
    enterSequenceIntoBoxes("4631");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Time: 00:03")).toBeInTheDocument();

    // Second valid unsuccessful attempt (5231 -> 3S 0D)
    enterSequenceIntoBoxes("5231");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Time: 00:05")).toBeInTheDocument();

    // Unsuccessful history must be newest-first (#2 then #1)
    const trailList = screen.getByRole("list", { name: "Decoding trail attempts" });
    let rows = within(trailList).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText("#2")).toBeInTheDocument();
    expect(within(rows[0]!).getByLabelText("Guess 5231")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("#1")).toBeInTheDocument();
    expect(within(rows[1]!).getByLabelText("Guess 4631")).toBeInTheDocument();

    // Winning guess (5234) stops timer, shows success panel, and is EXCLUDED from attempts history
    enterSequenceIntoBoxes("5234");
    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByText("4S 0D")).toBeInTheDocument();
    const decodedContainer = screen.getByLabelText("Decoded secret sequence 5234");
    expect(decodedContainer).toBeInTheDocument();

    // Success panel decoded boxes must use green success tokens (not YVS yellow bg-accent)
    const decodedBoxes = Array.from(decodedContainer.querySelectorAll("span"));
    expect(decodedBoxes).toHaveLength(4);
    for (const box of decodedBoxes) {
      expect(box).toHaveClass("bg-success", "text-success-foreground");
      expect(box).not.toHaveClass("bg-accent");
    }

    // Unsuccessful attempts history boxes must remain unchanged (not green)
    const historyBox = within(trailList).getByText("4");
    expect(historyBox).toHaveClass("bg-background", "text-foreground");
    expect(historyBox).not.toHaveClass("bg-success");

    expect(screen.getByText("Solved in 3 attempts")).toBeInTheDocument();
    expect(screen.getAllByText("Time: 00:05").length).toBeGreaterThanOrEqual(1);

    // Timer must stay frozen after win
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getAllByText("Time: 00:05").length).toBeGreaterThanOrEqual(1);

    // History still has ONLY the 2 unsuccessful attempts (#2 and #1)
    rows = within(screen.getByRole("list", { name: "Decoding trail attempts" })).getAllByRole(
      "listitem",
    );
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText("#2")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("#1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Guess 5234")).not.toBeInTheDocument();

    // Go Again resets round, timer, and history while keeping selected difficulty
    fireEvent.click(screen.getByRole("button", { name: "Go Again" }));
    expect(screen.queryByText("Code Decoded!")).not.toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Decoding trail attempts" })).not.toBeInTheDocument();
    expect((screen.getByLabelText("Difficulty") as HTMLSelectElement).value).toBe("easy");
    expect(codeSpy).toHaveBeenCalledTimes(2);
  });

  it("supports Medium (5 digits), Hard (6 digits), 7-letter God Mode, Reveal, and active-round confirmation", () => {
    vi.useFakeTimers();
    vi.spyOn(engine, "generateSecretCode").mockImplementation((difficultyId) => {
      if (difficultyId === "medium") return "01234";
      if (difficultyId === "hard") return "012345";
      if (difficultyId === "god") return "TUVWXYZ";
      return "5234";
    });

    render(<OneS2dPage />);

    const difficultySelect = screen.getByLabelText("Difficulty") as HTMLSelectElement;

    // Medium -> 5 boxes, Hard -> 6 boxes, God Mode -> 7 boxes
    fireEvent.change(difficultySelect, { target: { value: "medium" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(5);

    fireEvent.change(difficultySelect, { target: { value: "hard" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(6);

    fireEvent.change(difficultySelect, { target: { value: "god" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(7);
    expect(screen.getByRole("group", { name: "Decode" })).toHaveClass("flex-nowrap");

    // Enter one unsuccessful 7-letter lowercase guess -> normalized uppercase, timer starts
    enterSequenceIntoBoxes("abcdefg");
    const firstRow = screen.getByRole("listitem");
    expect(within(firstRow).getByLabelText("Guess ABCDEFG")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Time: 00:02")).toBeInTheDocument();

    // Difficulty change during active round requires confirmation
    fireEvent.change(difficultySelect, { target: { value: "easy" } });
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByRole("textbox")).toHaveLength(7);

    // Reveal stops timer, shows secret without adding fake attempt
    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    expect(screen.getByText("Round Revealed")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret sequence TUVWXYZ")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Time: 00:02")).toBeInTheDocument();

    // New Round retains God Mode and solves lowercase 7-letter secret
    fireEvent.click(screen.getByRole("button", { name: "New Round" }));
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect((screen.getByLabelText("Difficulty") as HTMLSelectElement).value).toBe("god");

    enterSequenceIntoBoxes("tuvwxyz");
    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByLabelText("Decoded secret sequence TUVWXYZ")).toBeInTheDocument();
    expect(screen.getByText("Solved in 1 attempt")).toBeInTheDocument();
  });
});
