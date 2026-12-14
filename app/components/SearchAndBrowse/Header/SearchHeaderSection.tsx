import React from "react";
import { useInstantSearch } from "react-instantsearch-core";
import { useSearchParams } from "react-router-dom";
import styles from "./SearchHeaderSection.module.scss";

/**
 * Renders mobile and desktop views for Listings navigation
 */
export const SearchHeaderSection = ({
  descriptionText,
}: {
  descriptionText: string;
}) => {
  const { indexUiState } = useInstantSearch();
  const [searchParams] = useSearchParams();
  // The index query can be shorter than the visitor's words; see SiteSearchInput.
  const query = searchParams.get("q") || indexUiState.query;
  return (
    <div className={styles.searchHeaderContainer}>
      <div className={styles.searchHeaderContainerLeft}>
        {query ? (
          <h1>Search results for "{query}"</h1>
        ) : (
          <h1>Search results</h1>
        )}
      </div>
    </div>
  );
};
