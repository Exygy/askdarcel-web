import { CategoryTerm, matchCategoryQuery } from "../categoryMatch";

const terms: CategoryTerm[] = [
  { name: "After School & Summer Programs", field: "categories" },
  { name: "After School Program", field: "subcategories" },
  { name: "Summer Program", field: "subcategories" },
  { name: "Arts & Culture", field: "categories" },
  { name: "Childcare", field: "categories" },
  { name: "Childcare Centers", field: "subcategories" },
  { name: "Family Support", field: "categories" },
  { name: "Health & Wellness", field: "categories" },
  { name: "Mental Health", field: "subcategories" },
  { name: "Sports & Recreation", field: "categories" },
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

  it.each([
    ["Mental Health español", "español"],
    ["Childcare 中文", "中文"],
    ["Mental Health Services for Teens", "for Teens"],
    ["Family Support services for youth programs", "for youth programs"],
  ])("keeps the visitor's own words after %s", (query, rest) => {
    expect(match(query)?.rest).toBe(rest);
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
