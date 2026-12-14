import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { SearchResultsHeader } from "./SearchResultsHeader";

jest.mock("react-instantsearch-core", () => ({
  useInstantSearch: () => ({ setIndexUiState: jest.fn() }),
}));

describe("SearchResultsHeader", () => {
  it("shows the plain count for all of San Francisco", () => {
    render(<SearchResultsHeader currentPage={0} totalResults={483} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 1 - 20 of 483 results"
    );
    expect(screen.getByRole("status")).not.toHaveTextContent("map area");
    expect(screen.queryByText(/in all of San Francisco/)).toBeNull();
  });

  it("says the count is for the map area and gives the citywide total", () => {
    const onShowAll = jest.fn();
    render(
      <SearchResultsHeader
        currentPage={0}
        totalResults={353}
        inMapArea
        citywideTotal={483}
        onShowAll={onShowAll}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 1 - 20 of 353 results in this map area"
    );
    expect(
      screen.getByText("483 results in all of San Francisco")
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Show all of San Francisco" })
    );
    expect(onShowAll).toHaveBeenCalled();
  });
});
