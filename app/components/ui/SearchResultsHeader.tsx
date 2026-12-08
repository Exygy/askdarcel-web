import React from "react";
import styles from "components/SearchAndBrowse/SearchResults/SearchResults.module.scss";
import ClearSearchButton from "components/SearchAndBrowse/Refinements/ClearSearchButton";
import { HITS_PER_PAGE } from "../../search/constants";

/**
 * Layout component for the header above the search results list that allows for
 * flexible composition of child components.
 */
export const SearchResultsHeader = ({
  currentPage,
  totalResults,
  onClearSearch,
  inMapArea = false,
  citywideTotal,
  onShowAll,
}: {
  currentPage: number;
  totalResults: number;
  onClearSearch?: () => void;
  /** The results are limited to the area the visitor searched on the map. */
  inMapArea?: boolean;
  citywideTotal?: number | null;
  onShowAll?: () => void;
}) => {
  const firstResultIndex = currentPage * HITS_PER_PAGE + 1;
  const lastResultIndex = Math.min(
    (currentPage + 1) * HITS_PER_PAGE,
    totalResults
  );
  return (
    <>
      <div className={styles.searchResultsHeader}>
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{ fontWeight: 500, fontSize: 16 }}
        >
          Showing <span style={{ fontWeight: 700 }}>{firstResultIndex}</span> -{" "}
          <span style={{ fontWeight: 700 }}>{lastResultIndex}</span> of{" "}
          <span style={{ fontWeight: 700 }}>{totalResults}</span> results
          {inMapArea && " in this map area"}
        </p>
        <ClearSearchButton onClearAll={onClearSearch} />
      </div>
      {inMapArea && citywideTotal != null && (
        <div className={styles.citywideTotal}>
          <p>{citywideTotal} results in all of San Francisco</p>
          {onShowAll && (
            <button
              type="button"
              className={styles.showAll}
              onClick={onShowAll}
            >
              Show all of San Francisco
            </button>
          )}
        </div>
      )}
    </>
  );
};
