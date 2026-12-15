import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("FYUni Homepage", () => {
  it("renders only the minimal hero heading in its content area", () => {
    const { container } = render(<HomePage />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Enter the World of Fyugos",
    });
    expect(heading).toBeInTheDocument();

    expect(screen.queryByText(/FYUni Fyugo Catalogue/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Curated Selection/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Featured Fyugos/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Explore Fyugos/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Instant Guest Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/GoLoc Active/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/About FYUni/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container.textContent?.trim()).toBe("Enter the World of Fyugos");
  });
});
