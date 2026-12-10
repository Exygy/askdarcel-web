import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { SubcategoryFilter } from "./SubcategoryFilter";

const mockRefine = jest.fn();
const mockClear = jest.fn();
let mockItems: { value: string; count: number; isRefined: boolean }[] = [];

jest.mock("react-instantsearch", () => ({
  useRefinementList: () => ({ items: mockItems, refine: mockRefine }),
  useClearRefinements: () => ({ refine: mockClear }),
}));

jest.mock("hooks/SFOpenData", () => ({
  useCategoryTerms: () => ({
    data: [
      { name: "Health & Wellness", parents: [] },
      { name: "Sports & Recreation", parents: [] },
      { name: "Dental Care", parents: ["Health & Wellness"] },
      { name: "Mental Health", parents: ["Health & Wellness"] },
      { name: "Vision Care", parents: ["Health & Wellness"] },
      { name: "Basketball", parents: ["Sports & Recreation"] },
    ],
  }),
}));

jest.mock("utils/SearchConfigContext", () => ({
  useSearchConfig: () => ({ currentConfig: {} }),
}));

jest.mock("../../../search/hooks", () => ({
  useSearchResults: () => ({ results: { nbHits: 483 }, query: "" }),
  useResultCount: () => 483,
}));

describe("SubcategoryFilter", () => {
  beforeEach(() => {
    mockRefine.mockClear();
    mockClear.mockClear();
    mockItems = [
      { value: "Mental Health", count: 189, isRefined: false },
      { value: "Dental Care", count: 30, isRefined: false },
      { value: "Vision Care", count: 0, isRefined: false },
      { value: "Basketball", count: 4, isRefined: false },
    ];
  });

  it("shows the category's subcategories with results, in alphabetical order", () => {
    render(<SubcategoryFilter categoryName="Health & Wellness" />);
    const labels = screen
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(labels).toEqual(["All483", "Dental Care30", "Mental Health189"]);
  });

  it("selects All when no subcategory is selected", () => {
    render(<SubcategoryFilter categoryName="Health & Wellness" />);
    expect(screen.getByRole("button", { name: /^All/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("refines by a subcategory, and All clears the selection", () => {
    mockItems[0].isRefined = true;
    render(<SubcategoryFilter categoryName="Health & Wellness" />);
    expect(
      screen.getByRole("button", { name: /^Mental Health/ })
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: /^Dental Care/ }));
    expect(mockRefine).toHaveBeenCalledWith("Dental Care");

    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    expect(mockClear).toHaveBeenCalled();
  });
});
