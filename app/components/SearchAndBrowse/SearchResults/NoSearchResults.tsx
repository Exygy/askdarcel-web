import React from "react";
import { Link } from "react-router-dom";
import { useTopLevelCategories } from "hooks/TypesenseHooks";
import { categoryToSlug } from "utils/categoryIcons";
import styles from "./NoSearchResults.module.scss";

export const NoSearchResults = ({
  query,
  isCitywide,
  onShowAll,
}: {
  query: string;
  isCitywide: boolean;
  /** Only when the search was limited by "Search this area". */
  onShowAll?: () => void;
}) => {
  const { categories } = useTopLevelCategories();
  const names = categories
    .map((category) => category.value)
    .sort((a, b) => a.localeCompare(b));

  return (
    <div className={styles.message}>
      <h3 className={styles.title}>
        {query ? `No results for “${query}”` : "No results"}
      </h3>
      <p className={styles.text}>
        {isCitywide
          ? "We searched all of San Francisco."
          : "We searched only part of San Francisco."}
        {onShowAll && (
          <>
            {" "}
            <button type="button" className={styles.link} onClick={onShowAll}>
              Show all of San Francisco
            </button>
          </>
        )}
      </p>
      {names.length > 0 && (
        <>
          <p className={styles.text}>
            Try a different word, check the spelling, or browse a category:
          </p>
          <ul className={styles.categories}>
            {names.map((name) => (
              <li key={name}>
                <Link
                  className={styles.category}
                  to={`/${categoryToSlug(name)}/results`}
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className={styles.submit}>
        Know of a program that should be listed?{" "}
        <a href="mailto:Our415@dcyf.org?subject=Submit%20a%20resource">
          Submit a resource
        </a>
      </p>
    </div>
  );
};
