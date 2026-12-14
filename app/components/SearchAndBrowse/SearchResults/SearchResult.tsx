import React, { forwardRef } from "react";
import type { SearchHit } from "../../../search/types";
import { Link } from "react-router-dom";
import { LabelTag } from "components/ui/LabelTag";
import { formatPhoneNumber, renderAddressMetadata } from "utils";
import { removeAsterisksAndHashes } from "utils/strings";
import ReactMarkdown from "react-markdown";
import styles from "./SearchResults.module.scss";

interface SearchResultProps {
  hit: SearchHit;
  index: number;
  /** Must match the number on the result's map marker. */
  number?: number;
  isHighlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onShowOnMap?: () => void;
}

export const SearchResult = forwardRef<HTMLDivElement, SearchResultProps>(
  (props, ref) => {
    const {
      hit,
      index,
      number = index + 1,
      isHighlighted,
      onMouseEnter,
      onMouseLeave,
      onShowOnMap,
    } = props;
    const hasMapLocation = (hit.locations?.length ?? 0) > 0;

    return (
      // ref is for focusing on the first search hit when user paginates and scrolls to top
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- mouse and focus handlers only highlight the result's map marker
      <div
        className={`${styles.searchResult} ${
          isHighlighted ? styles.searchResultHighlighted : ""
        }`}
        id={`search-result-${hit.id}`}
        ref={ref}
        tabIndex={-1}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={(event) => {
          // The card itself is focused only for scroll-to-top on a new page.
          if (event.target !== event.currentTarget) onMouseEnter?.();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            onMouseLeave?.();
          }
        }}
      >
        <div className={styles.searchResultContentContainer}>
          <div>
            <div className={styles.titleContainer}>
              <div>
                <h3 className={styles.title}>
                  <span className={styles.resultNumber}>{number}. </span>
                  <Link
                    to={{
                      pathname:
                        hit.type === "service"
                          ? `/services/${hit.service_id}`
                          : `/organizations/${hit.organization_id}`,
                    }}
                    className={`notranslate ${styles.titleLink}`}
                  >
                    {hit.name}
                  </Link>
                </h3>
                {hit.type === "service" && (
                  <div className={styles.serviceOf}>
                    <Link
                      to={`/organizations/${hit.organization_id}`}
                      className={`notranslate ${styles.serviceOfLink}`}
                    >
                      {hit.organization_name}
                    </Link>
                  </div>
                )}
              </div>
              <div className={styles.searchResultSubcatContainer}>
                <LabelTag label={hit.type} />
              </div>
            </div>
          </div>
          <div className="print-only">
            <p>
              <strong>Call:</strong> {hit.phoneNumber}
            </p>
            <p>
              <strong>Website:</strong> {hit.websiteUrl}
            </p>
          </div>
          <div className={styles.searchResultContent}>
            <div className={styles.searchText}>
              <div className={`notranslate ${styles.address}`}>
                {!hit.addresses || hit.addresses.length === 0 ? (
                  <span className={styles.noLocationBadge}>
                    No location available
                  </span>
                ) : (
                  renderAddressMetadata(hit)
                )}
                {onShowOnMap && hasMapLocation && (
                  <button
                    type="button"
                    className={`no-print ${styles.showOnMap}`}
                    onClick={onShowOnMap}
                  >
                    Show on map
                  </button>
                )}
              </div>
              {/* Once we can update all dependencies, we can add remarkBreaks as remarkPlugin here */}
              <ReactMarkdown
                className={`rendered-markdown ${styles.description}`}
                linkTarget="_blank"
              >
                {hit.description
                  ? removeAsterisksAndHashes(hit.description)
                  : ""}
              </ReactMarkdown>
            </div>
          </div>
        </div>
        <div className={`${styles.sideLinks} no-print`}>
          {hit.phoneNumber && (
            <a
              href={`tel:${hit.phoneNumber}`}
              className={`${styles.icon} ${styles["icon-phone"]}`}
              aria-label={`Call ${hit.name}: ${formatPhoneNumber(
                hit.phoneNumber
              )}`}
            />
          )}
          {hit.organization_website && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={hit.organization_website}
              className={`${styles.icon} ${styles["icon-popout"]}`}
              aria-label={`Visit ${hit.name} website (opens in new tab)`}
            />
          )}
        </div>
      </div>
    );
  }
);
