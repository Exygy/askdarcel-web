import React, { FormEvent, useEffect, useState } from "react";
import { useSearchQuery } from "../../search/hooks";
import classNames from "classnames";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import styles from "./SiteSearchInput.module.scss";

/**
 * Sitewide search input. On submit, either navigates to /search (from other pages)
 * or directly updates the InstantSearch query (when already on /search).
 */
export const SiteSearchInput = () => {
  const { query, setQuery } = useSearchQuery();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  // On /search, the query sent to the index can be shorter than the visitor's
  // words, when they name a category.
  const shownQuery =
    location.pathname === "/search" ? searchParams.get("q") ?? query : query;
  const [inputValue, setInputValue] = useState(shownQuery);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    if (location.pathname === "/search") {
      setQuery(inputValue);
      // Keep URL in sync so back navigation restores the correct query
      setSearchParams({ q: inputValue }, { replace: true });
      window.scrollTo(0, 0);
    } else {
      navigate(`/search?q=${encodeURIComponent(inputValue)}`);
    }
    return false;
  };

  useEffect(() => {
    setInputValue(shownQuery);
  }, [shownQuery]);

  return (
    <form
      onSubmit={submitSearch}
      className={classNames(styles.navSearch, "no-print")}
      role="search"
    >
      <span className={styles.searchLabel} aria-hidden="true">
        Search
      </span>
      <input
        onChange={(e) => setInputValue(e.target.value)}
        value={inputValue}
        type="text"
        className={styles.searchField}
        name="srch-term"
        id="srch-term"
        aria-label="Search for a service or organization"
      />
      <button
        type="submit"
        aria-label="Search"
        className={`${styles.searchIcon} fa-solid fa-magnifying-glass`}
      />
    </form>
  );
};
