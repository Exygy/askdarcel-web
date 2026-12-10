export interface CategoryTerm {
  name: string;
  /** Empty for a top-level category. */
  parents: string[];
}

export interface CategoryMatch {
  term: CategoryTerm;
  /** The rest of the search after the category or subcategory name. */
  rest: string;
  /** The search filter that matches browsing the term. */
  filter: string;
}

// Agreed in the search mockups: these words don't change which category a
// search names, so "Mental Health Services" matches Mental Health.
const IGNORED_WORDS = new Set(["service", "services", "program", "programs"]);

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !IGNORED_WORDS.has(word));

// Backticks, because some names have parentheses, which Typesense can't
// parse inside single quotes.
const escapeFilterValue = (value: string) => value.replace(/`/g, "\\`");

/**
 * Finds the category or subcategory whose name the search starts with,
 * preferring the longest name.
 */
export const matchCategoryQuery = (
  query: string,
  terms: CategoryTerm[]
): CategoryMatch | null => {
  const queryWords = words(query);
  if (queryWords.length === 0) return null;

  let best: { term: CategoryTerm; length: number } | null = null;
  terms.forEach((term) => {
    const termWords = words(term.name);
    const isPrefix =
      termWords.length > 0 &&
      termWords.length <= queryWords.length &&
      termWords.every((word, i) => queryWords[i] === word);
    if (isPrefix && (!best || termWords.length > best.length)) {
      best = { term, length: termWords.length };
    }
  });
  if (!best) return null;

  const { term, length } = best as { term: CategoryTerm; length: number };
  const field = term.parents.length > 0 ? "subcategories" : "categories";
  return {
    term,
    rest: queryWords.slice(length).join(" "),
    filter: `${field}:=\`${escapeFilterValue(term.name)}\``,
  };
};
