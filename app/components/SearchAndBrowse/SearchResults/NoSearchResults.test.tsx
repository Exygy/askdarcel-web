import React from "react";
import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { NoSearchResults } from "./NoSearchResults";

const renderMessage = (
  props: Omit<Parameters<typeof NoSearchResults>[0], "categories">
) =>
  render(
    <MemoryRouter>
      <NoSearchResults
        categories={["Sports & Recreation", "Family Support"]}
        {...props}
      />
    </MemoryRouter>
  );

describe("NoSearchResults", () => {
  it("says the search covered all of San Francisco and links to each category", () => {
    renderMessage({ query: "quinceanera", isCitywide: true });
    expect(
      screen.getByText("No results for “quinceanera”")
    ).toBeInTheDocument();
    expect(
      screen.getByText("We searched all of San Francisco.")
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Family Support",
      "Sports & Recreation",
      "Submit a resource",
    ]);
    expect(links[0]).toHaveAttribute("href", "/family-support/results");
    expect(links[2]).toHaveAttribute(
      "href",
      "mailto:Our415@dcyf.org?subject=Submit%20a%20resource"
    );
  });

  it("offers all of San Francisco after Search this area", () => {
    const onShowAll = jest.fn();
    renderMessage({ query: "quinceanera", isCitywide: false, onShowAll });
    expect(
      screen.getByText(/We searched only part of San Francisco/)
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Show all of San Francisco" })
    );
    expect(onShowAll).toHaveBeenCalled();
  });
});
