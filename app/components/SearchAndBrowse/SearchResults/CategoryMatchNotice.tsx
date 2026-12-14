import React from "react";
import type { CategoryMatch } from "../../../search/categoryMatch";
import { joinWithAnd } from "../SearchMap/ResultMarkerGroup";
import styles from "./CategoryMatchNotice.module.scss";

export const CategoryMatchNotice = ({
  match,
  parents,
  query,
  textSearchTotal,
  onSearchAll,
}: {
  match: CategoryMatch;
  /** The categories a matched subcategory belongs to, once known. */
  parents: string[];
  query: string;
  textSearchTotal: number | null;
  onSearchAll: () => void;
}) => {
  const { term, rest } = match;
  let after = ".";
  if (rest) after = ` that mention “${rest}”.`;
  else if (parents.length > 0) {
    after = `, part of ${joinWithAnd(parents)}.`;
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
