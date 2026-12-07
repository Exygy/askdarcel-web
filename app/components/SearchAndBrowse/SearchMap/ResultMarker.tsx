import React, { forwardRef } from "react";
import classNames from "classnames";
import markerDefault from "assets/img/markers/marker-default.svg";
import markerHighlighted from "assets/img/markers/marker-highlighted.svg";
import markerFocused from "assets/img/markers/marker-focused.svg";
import markerDefaultWide from "assets/img/markers/marker-default-wide.svg";
import markerHighlightedWide from "assets/img/markers/marker-highlighted-wide.svg";
import markerFocusedWide from "assets/img/markers/marker-focused-wide.svg";
import styles from "./ResultMarker.module.scss";

interface ResultMarkerProps {
  label: string;
  ariaLabel: string;
  isHighlighted: boolean;
  isOpen: boolean;
  popupId: string;
  onClick: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

// Numbered map marker for the search results page. The marker is a button so
// it can be reached with Tab and opened with Enter.
export const ResultMarker = forwardRef<HTMLButtonElement, ResultMarkerProps>(
  (
    {
      label,
      ariaLabel,
      isHighlighted,
      isOpen,
      popupId,
      onClick,
      onMouseEnter,
      onMouseLeave,
    },
    ref
  ) => {
    const isWide = label.length > 2;

    return (
      <button
        ref={ref}
        type="button"
        className={classNames(styles.marker, {
          [styles.wide]: isWide,
          [styles.highlighted]: isHighlighted || isOpen,
        })}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popupId : undefined}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <img
          className={styles.ring}
          src={isWide ? markerFocusedWide : markerFocused}
          alt=""
        />
        <img
          className={styles.pinDefault}
          src={isWide ? markerDefaultWide : markerDefault}
          alt=""
        />
        <img
          className={styles.pinHighlighted}
          src={isWide ? markerHighlightedWide : markerHighlighted}
          alt=""
        />
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      </button>
    );
  }
);

ResultMarker.displayName = "ResultMarker";
