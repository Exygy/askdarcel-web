import React from "react";
import styles from "components/SearchAndBrowse/SearchResults/SearchResults.module.scss";

export const NoSearchResultsDisplay = () => (
  <div className={styles.noResultsMessage}>
    <div className={styles.noResultsText}>
      No results found in your area.
      <br /> Try a different location, filter, or search term.
    </div>
  </div>
);
