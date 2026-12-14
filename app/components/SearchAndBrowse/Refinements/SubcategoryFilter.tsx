import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import classNames from "classnames";
import { useClearRefinements, useRefinementList } from "react-instantsearch";
import { useCategoryTerms } from "hooks/SFOpenData";
import { useSearchConfig } from "utils/SearchConfigContext";
import { useResultCount, useSearchResults } from "../../../search/hooks";
import chevronDown from "assets/img/chevron-down-orange.svg";
import styles from "./SubcategoryFilter.module.scss";

const MOBILE_QUERY = "(max-width: 767px)";
const COLLAPSED_LINES = 2;

interface Button {
  value: string;
  count: number;
  isRefined: boolean;
}

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia?.(MOBILE_QUERY).matches ?? false
  );
  useEffect(() => {
    const query = window.matchMedia?.(MOBILE_QUERY);
    if (!query) return undefined;
    const update = () => setIsMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isMobile;
};

export const SubcategoryFilter = ({
  categoryName,
}: {
  categoryName: string;
}) => {
  const { data: terms } = useCategoryTerms();
  const subcategoryNames = terms
    ?.filter((term) => term.parents.includes(categoryName))
    .map((term) => term.name);

  const { items, refine } = useRefinementList({
    attribute: "subcategories",
    limit: 9999,
  });
  const { refine: clearSubcategories } = useClearRefinements({
    includedAttributes: ["subcategories"],
  });
  const { results, query, isSearching } = useSearchResults();
  const { currentConfig } = useSearchConfig();

  const hasSelection = items.some((item) => item.isRefined);
  // With a subcategory selected, the results no longer give the category total.
  const categoryTotal = useResultCount(
    hasSelection ? { ...currentConfig, query } : null
  );
  // Keeps the last count while a new one loads, so the buttons don't shift.
  const lastAllCount = useRef<number | null>(null);
  const resultsTotal = isSearching ? null : results?.nbHits;
  const allCount =
    (hasSelection ? categoryTotal : resultsTotal) ?? lastAllCount.current;
  lastAllCount.current = allCount;

  const names = new Set(subcategoryNames);
  const buttons: Button[] = items
    .filter(
      (item) => names.has(item.value) && (item.count > 0 || item.isRefined)
    )
    .map(({ value, count, isRefined }) => ({ value, count, isRefined }))
    .sort((a, b) => a.value.localeCompare(b.value));

  const isMobile = useIsMobile();
  const [isExpanded, setIsExpanded] = useState(false);
  const isCollapsible = isMobile && !isExpanded;
  const ordered = isCollapsible
    ? [
        ...buttons.filter((b) => b.isRefined),
        ...buttons.filter((b) => !b.isRefined),
      ]
    : buttons;

  const listRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const layoutKey = `${width}|${ordered
    .map((b) => `${b.value}:${b.count}`)
    .join(",")}|${allCount}`;
  const [measured, setMeasured] = useState<{ key: string; count: number }>();

  const hasList = !!subcategoryNames && buttons.length > 0;

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width))
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasList]);

  useLayoutEffect(() => {
    if (!isCollapsible || measured?.key === layoutKey || !listRef.current) {
      return;
    }
    const elements = Array.from(listRef.current.children) as HTMLElement[];
    const lineTops = Array.from(new Set(elements.map((el) => el.offsetTop)))
      .sort((a, b) => a - b)
      .slice(0, COLLAPSED_LINES);
    const lastTop = lineTops[lineTops.length - 1] ?? 0;
    setMeasured({
      key: layoutKey,
      count: elements.filter((el) => el.offsetTop <= lastTop).length,
    });
  }, [isCollapsible, measured?.key, layoutKey]);

  if (!hasList) return null;

  // The "All" button is counted with the others.
  const visibleCount =
    isCollapsible && measured?.key === layoutKey
      ? measured.count
      : ordered.length + 1;
  const hiddenCount = ordered.length + 1 - visibleCount;
  const shown = ordered.slice(0, Math.max(visibleCount - 1, 0));

  const select = (value: string | null, button: HTMLButtonElement) => {
    // Safari doesn't focus a clicked button. Focus here keeps the results
    // page from moving focus to the first result.
    button.focus({ preventScroll: true });
    if (value === null) clearSubcategories();
    else refine(value);
    setIsExpanded(false);
  };

  return (
    <div className={styles.panel}>
      <div
        ref={listRef}
        className={styles.buttons}
        role="group"
        aria-label={`${categoryName} subcategories`}
        data-keeps-focus
      >
        <button
          type="button"
          className={classNames(styles.button, {
            [styles.selected]: !hasSelection,
          })}
          aria-pressed={!hasSelection}
          onClick={(e) => select(null, e.currentTarget)}
        >
          <span className={styles.label}>All</span>
          {allCount !== null && (
            <span className={styles.count}>{allCount}</span>
          )}
        </button>
        {shown.map((b) => (
          <button
            key={b.value}
            type="button"
            className={classNames(styles.button, {
              [styles.selected]: b.isRefined,
            })}
            aria-pressed={b.isRefined}
            onClick={(e) => select(b.value, e.currentTarget)}
          >
            <span className={styles.label}>{b.value}</span>
            <span className={styles.count}>{b.count}</span>
          </button>
        ))}
      </div>
      {isMobile && (hiddenCount > 0 || isExpanded) && (
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Show fewer" : `Show ${hiddenCount} more`}
          <img
            className={classNames(styles.chevron, {
              [styles.chevronUp]: isExpanded,
            })}
            src={chevronDown}
            alt=""
          />
        </button>
      )}
    </div>
  );
};
