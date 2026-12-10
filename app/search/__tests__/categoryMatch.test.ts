import { CategoryTerm, matchCategoryQuery } from "../categoryMatch";

const terms: CategoryTerm[] = [
  { name: "After School & Summer Programs", parents: [] },
  { name: "After School Program", parents: ["After School & Summer Programs"] },
  { name: "Summer Program", parents: ["After School & Summer Programs"] },
  { name: "Arts & Culture", parents: [] },
  { name: "Childcare", parents: [] },
  { name: "Childcare Centers", parents: ["Childcare"] },
  { name: "Family Support", parents: [] },
  { name: "Health & Wellness", parents: [] },
  { name: "Mental Health", parents: ["Health & Wellness"] },
  { name: "Sports & Recreation", parents: [] },
];

const match = (query: string) => matchCategoryQuery(query, terms);

describe("matchCategoryQuery", () => {
  it.each([
    ["After School & Summer Programs", "After School & Summer Programs"],
    ["After School Program", "After School Program"],
    ["Sports and Recreation", "Sports & Recreation"],
    ["Mental Health Services", "Mental Health"],
    ["Family Support Services", "Family Support"],
  ])("matches DCYF's query %s to %s", (query, name) => {
    expect(match(query)?.term.name).toBe(name);
    expect(match(query)?.rest).toBe("");
  });

  it.each([
    "Jobs for Teens",
    "Youth Workforce Development",
    "Infant and Toddler Programs",
    "Arts Programs",
    "health",
    "programs",
  ])("leaves %s as a text search", (query) => {
    expect(match(query)).toBeNull();
  });

  it("searches the rest of the query within the match", () => {
    const result = match("mental health spanish");
    expect(result?.term.name).toBe("Mental Health");
    expect(result?.rest).toBe("spanish");
  });

  it("prefers the longest name", () => {
    expect(match("childcare centers")?.term.name).toBe("Childcare Centers");
    expect(match("childcare")?.term.name).toBe("Childcare");
  });

  it("filters by category or subcategory", () => {
    expect(match("family support")?.filter).toBe(
      "categories:=`Family Support`"
    );
    expect(match("mental health")?.filter).toBe(
      "subcategories:=`Mental Health`"
    );
  });
});
