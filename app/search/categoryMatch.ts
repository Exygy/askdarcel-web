export interface CategoryTerm {
  name: string;
  field: "categories" | "subcategories";
}

export interface CategoryMatch {
  term: CategoryTerm;
  /** The visitor's words after the category or subcategory name. */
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

const isIgnoredWord = (token: string) =>
  IGNORED_WORDS.has(token.toLowerCase().replace(/[^a-z]/g, ""));

/**
 * The visitor's own text after the first `count` matched words, keeping
 * accents and other scripts. Null when a matched word ends inside a token.
 */
const textAfter = (query: string, count: number) => {
  const tokens = query.trim().split(/\s+/);
  let matched = 0;
  let index = 0;
  while (index < tokens.length && matched < count) {
    matched += words(tokens[index]).length;
    index += 1;
  }
  if (matched > count) return null;
  while (index < tokens.length && isIgnoredWord(tokens[index])) index += 1;
  return tokens.slice(index).join(" ");
};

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
  return {
    term,
    rest: textAfter(query, length) ?? queryWords.slice(length).join(" "),
    filter: `${term.field}:=\`${escapeFilterValue(term.name)}\``,
  };
};
