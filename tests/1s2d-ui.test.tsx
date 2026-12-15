import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import OneS2dPage from "@/app/fyugos/1s2d/page";
import { IzuzuEntryCard } from "@/components/guest/IzuzuEntryCard";
import * as engine from "@/lib/fyugos/1s2d/engine";
import { getExistingIzuzuSession } from "@/lib/guest-session";
import { mockRouterPush } from "./setup";

function enterSequenceIntoBoxes(sequence: string) {
  const boxes = screen.getAllByRole("textbox");
  for (let index = 0; index < sequence.length; index += 1) {
    fireEvent.change(boxes[index]!, { target: { value: sequence[index]! } });
  }
}

describe("1s2d simplified interface and gameplay", () => {
  it("renders State A instructions screen without removed UI elements and opens/closes Info popover", () => {
    vi.spyOn(engine, "generateSecretCode").mockReturnValue("7391");
    const { container } = render(<OneS2dPage />);

    expect(screen.getByRole("heading", { level: 1, name: "1s2d" })).toBeInTheDocument();
    expect(screen.getByText("Decode the Code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Instructions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();

    // Removed elements must not appear inside 1s2d
    expect(screen.queryByRole("link", { name: /Exit Fyugo/i })).not.toBeInTheDocument();
    expect(screen.queryByText("izuzu")).not.toBeInTheDocument();
    expect(screen.queryByText(/Code-Breaking Console/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hidden Secret Code/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Decode$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Digit Keypad/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Bulls|Cows/i)).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain("7391");

    // Info button toggles instructions dropdown/popover
    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    fireEvent.click(infoBtn);
    expect(screen.queryByText("How to Play")).not.toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it("preserves guest entry outside 1s2d via IzuzuEntryCard", () => {
    render(<IzuzuEntryCard />);

    expect(screen.getByText("No login need, just go and have fun")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Go as izuzu/i }));

    expect(getExistingIzuzuSession()?.displayName).toBe("izuzu");
    expect(mockRouterPush).toHaveBeenCalledWith("/fyugos/1s2d");
  });

  it("transitions via Go to State B, auto-submits valid boxes, scores S/D, and shows victory", () => {
    const codeSpy = vi
      .spyOn(engine, "generateSecretCode")
      .mockReturnValueOnce("5234")
      .mockReturnValueOnce("0912");

    const { container } = render(<OneS2dPage />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    // Row 1–4 structure verified
    expect(screen.getByRole("button", { name: "Instructions" })).toBeInTheDocument();
    const modeSelect = screen.getByLabelText("Mode:") as HTMLSelectElement;
    expect(modeSelect).toBeInTheDocument();
    expect(Array.from(modeSelect.options).map((opt) => opt.text)).toEqual([
      "Easy — 4 digits",
      "Medium — 5 digits",
      "Hard — 6 digits",
      "Expert — 7 digits",
      "God Mode — 4 unique alphabetic characters",
    ]);

    expect(screen.getByRole("button", { name: /Attempts: 0/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reveal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restart" })).toBeInTheDocument();
    expect(screen.getByText("Decode")).toBeInTheDocument();

    // Info remains accessible during gameplay
    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    fireEvent.click(infoBtn);

    // 4 single-row boxes for Easy
    const boxes = screen.getAllByRole("textbox") as HTMLInputElement[];
    expect(boxes).toHaveLength(4);
    expect(screen.getByRole("group", { name: "Decode" })).toHaveClass("flex-nowrap");

    // Rejects invalid letter and duplicate digit without recording
    fireEvent.change(boxes[0]!, { target: { value: "a" } });
    expect(boxes[0]!.value).toBe("");
    expect(screen.getByText("Digits 0–9 only.")).toBeInTheDocument();

    fireEvent.change(boxes[0]!, { target: { value: "4" } });
    fireEvent.change(boxes[1]!, { target: { value: "4" } });
    expect(boxes[1]!.value).toBe("");
    expect(screen.getByText("Repeated characters are not allowed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Attempts: 0/i })).toBeInTheDocument();

    // Complete 4631 -> auto-submits 1S 1D and clears boxes
    fireEvent.change(boxes[1]!, { target: { value: "6" } });
    fireEvent.change(boxes[2]!, { target: { value: "3" } });
    fireEvent.change(boxes[3]!, { target: { value: "1" } });

    expect(screen.getByRole("button", { name: /Attempts: 1/i })).toBeInTheDocument();
    expect(boxes.every((box) => box.value === "")).toBe(true);
    expect(container.innerHTML).not.toContain("5234");

    // Second guess 5231 -> 3S 0D
    enterSequenceIntoBoxes("5231");
    expect(screen.getByRole("button", { name: /Attempts: 2/i })).toBeInTheDocument();

    // Winning guess 5234 -> 4S 0D
    enterSequenceIntoBoxes("5234");
    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByText("4S 0D")).toBeInTheDocument();
    expect(screen.getByText("Solved in 3 attempts")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret code 5234")).toBeInTheDocument();

    // Chronological attempts history
    const trailList = screen.getByRole("list", { name: "Decoding trail attempts" });
    const rows = within(trailList).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText("#1")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("1 S")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("1 D")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("#3")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("4 S")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("0 D")).toBeInTheDocument();

    // Restart via Play Again resets cleanly
    fireEvent.click(screen.getByRole("button", { name: "Play Again" }));
    expect(screen.queryByText("Code Decoded!")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Attempts: 0/i })).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("0912");
    expect(codeSpy).toHaveBeenCalledTimes(2);

    vi.restoreAllMocks();
  });

  it("supports Reveal, active-round Restart/Mode confirmation, 5–7 digit boxes, and God Mode", () => {
    vi.spyOn(engine, "generateSecretCode").mockImplementation((difficultyId) => {
      if (difficultyId === "medium") return "01234";
      if (difficultyId === "hard") return "012345";
      if (difficultyId === "expert") return "0123456";
      if (difficultyId === "god") return "WXYZ";
      return "5234";
    });

    render(<OneS2dPage />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    const modeSelect = screen.getByLabelText("Mode:") as HTMLSelectElement;

    // 5, 6, and 7 digit box counts when 0 attempts are made
    fireEvent.change(modeSelect, { target: { value: "medium" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(5);

    fireEvent.change(modeSelect, { target: { value: "hard" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(6);

    fireEvent.change(modeSelect, { target: { value: "expert" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(7);

    // Submit 1 guess so round becomes active, then verify mode change asks confirmation
    enterSequenceIntoBoxes("9876543");
    expect(screen.getByRole("button", { name: /Attempts: 1/i })).toBeInTheDocument();

    fireEvent.change(modeSelect, { target: { value: "god" } });
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    // Cancel keeps active Expert round
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByRole("textbox")).toHaveLength(7);
    expect(screen.getByRole("button", { name: /Attempts: 1/i })).toBeInTheDocument();

    // Confirm switches to God Mode
    fireEvent.change(modeSelect, { target: { value: "god" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getAllByRole("textbox")).toHaveLength(4);
    expect(screen.getByText("A–Z")).toBeInTheDocument();

    // Reveal exposes the God Mode secret clearly and locks inputs
    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    expect(screen.getByText("Round Revealed")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret code WXYZ")).toBeInTheDocument();
    for (const box of screen.getAllByRole("textbox")) {
      expect(box).toBeDisabled();
    }

    // Restart from revealed state starts fresh and solves lowercase God Mode input
    fireEvent.click(screen.getByRole("button", { name: "New Round" }));
    expect(screen.queryByText("Round Revealed")).not.toBeInTheDocument();
    enterSequenceIntoBoxes("wxyz");
    expect(screen.getByText("Code Decoded!")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret code WXYZ")).toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
