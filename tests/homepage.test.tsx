import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("FYUni Homepage", () => {
  it("renders Welcome to FYUniverse, description, and Explore Fyugos + About FYUni buttons only", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Welcome to FYUniverse",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Discover interactive experiences, challenge your mind, and explore the evolving world of FYUniverse through FYUni.",
      ),
    ).toBeInTheDocument();

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Explore Fyugos/i })).toHaveAttribute(
      "href",
      "/fyugos",
    );
    expect(screen.getByRole("link", { name: /About FYUni/i })).toHaveAttribute("href", "/about");

    expect(screen.queryByText(/FYUni Fyugo Catalogue/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Curated Selection/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Featured Fyugos/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fyugo Discovery/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Instant Guest Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/GoLoc Active/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
