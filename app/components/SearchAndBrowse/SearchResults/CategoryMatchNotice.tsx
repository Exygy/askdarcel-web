import React from "react";
import type { CategoryMatch } from "../../../search/categoryMatch";
import styles from "./CategoryMatchNotice.module.scss";

const joinWithAnd = (parts: string[]) =>
  parts.length < 2
    ? parts.join("")
    : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

export const CategoryMatchNotice = ({
  match,
  query,
  textSearchTotal,
  onSearchAll,
}: {
  match: CategoryMatch;
  query: string;
  textSearchTotal: number | null;
  onSearchAll: () => void;
}) => {
  const { term, rest } = match;
  let after = ".";
  if (rest) after = ` that mention “${rest}”.`;
  else if (term.parents.length > 0) {
    after = `, part of ${joinWithAnd(term.parents)}.`;
  }

  return (
    <div className={styles.notice}>
      <p className={styles.text}>
        Showing results in <strong>{term.name}</strong>
        {after}
      </p>
      <button type="button" className={styles.link} onClick={onSearchAll}>
        Search all services for “{query}” instead
        {textSearchTotal !== null && ` (${textSearchTotal} results)`}
      </button>
    </div>
  );
};
