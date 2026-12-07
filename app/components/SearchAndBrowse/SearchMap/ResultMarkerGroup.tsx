import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import classNames from "classnames";
import { XMarkIcon } from "@heroicons/react/16/solid";
import SearchEntry from "components/SearchAndBrowse/SearchMap/SearchEntry";
import { groupHitsByLocation } from "utils/map";
import type { SearchHit, Location } from "../../../search/types";
import { ResultMarker } from "./ResultMarker";
import styles from "./ResultMarkerGroup.module.scss";

export interface MarkerGroup {
  key: string;
  lat: number;
  lng: number;
  location: Location;
  items: { hit: SearchHit; number: number }[];
}

// One marker per location. Results at the same location share a marker, and a
// result with several locations gets a marker at each. Groups are ordered by
// their lowest result number, which sets the Tab order of the markers.
export const buildMarkerGroups = (hits: SearchHit[]): MarkerGroup[] => {
  const numberByHitId = new Map(hits.map((hit, i) => [hit.id, i + 1]));
  return Object.entries(groupHitsByLocation(hits))
    .map(([key, entries]) => {
      const seen = new Set<string>();
      const items = entries
        .filter(({ hit }) => !seen.has(hit.id) && seen.add(hit.id))
        .map(({ hit }) => ({ hit, number: numberByHitId.get(hit.id) ?? 0 }))
        .sort((a, b) => a.number - b.number);
      return {
        key,
        lat: Number(entries[0].location.lat),
        lng: Number(entries[0].location.long),
        location: entries[0].location as Location,
        items,
      };
    })
    .sort((a, b) => a.items[0].number - b.items[0].number);
};

const joinWithAnd = (parts: string[]) =>
  parts.length < 2
    ? parts.join("")
    : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

// The wide marker fits two numbers, such as "17, 18".
export const markerLabel = (numbers: number[]) =>
  numbers.length <= 2
    ? numbers.join(", ")
    : `${numbers.slice(0, 2).join(", ")} +${numbers.length - 2}`;

export const markerAriaLabel = (group: MarkerGroup) => {
  const numbers = group.items.map((item) => String(item.number));
  const names = group.items.map((item) => item.hit.name);
  const address = group.location.address?.address_1;
  return [
    `${numbers.length > 1 ? "Results" : "Result"} ${joinWithAnd(numbers)}`,
    joinWithAnd(names),
    address,
  ]
    .filter(Boolean)
    .join(", ");
};

interface ResultMarkerGroupProps {
  // google-map-react reads lat and lng from its children's props.
  lat: number;
  lng: number;
  group: MarkerGroup;
  isHighlighted: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onHover: (hitIds: string[] | null) => void;
  onShowInList?: (hitId: string) => void;
}

/* eslint-disable react/no-unused-prop-types */
export const ResultMarkerGroup = forwardRef<
  HTMLButtonElement,
  ResultMarkerGroupProps
>(
  (
    { group, isHighlighted, isOpen, onOpen, onClose, onHover, onShowInList },
    ref
  ) => {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => buttonRef.current as HTMLButtonElement);
    const popupId = `marker-details-${group.key}`;

    // Close the details when the user clicks elsewhere on the page.
    useEffect(() => {
      if (!isOpen) return undefined;
      const handleMouseDown = (event: MouseEvent) => {
        if (!wrapperRef.current?.contains(event.target as Node)) onClose();
      };
      document.addEventListener("mousedown", handleMouseDown);
      return () => document.removeEventListener("mousedown", handleMouseDown);
    }, [isOpen, onClose]);

    const closeAndFocusMarker = () => {
      onClose();
      buttonRef.current?.focus();
    };

    return (
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape is handled for the marker and its details together
      <div
        ref={wrapperRef}
        className={classNames(styles.group, {
          [styles.raised]: isHighlighted || isOpen,
        })}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen) {
            event.stopPropagation();
            closeAndFocusMarker();
          }
        }}
      >
        <ResultMarker
          ref={buttonRef}
          label={markerLabel(group.items.map((item) => item.number))}
          ariaLabel={markerAriaLabel(group)}
          isHighlighted={isHighlighted}
          isOpen={isOpen}
          popupId={popupId}
          onClick={() => (isOpen ? onClose() : onOpen())}
          onMouseEnter={() => onHover(group.items.map((item) => item.hit.id))}
          onMouseLeave={() => onHover(null)}
        />
        {isOpen && (
          <div id={popupId} className={styles.popup}>
            <button
              type="button"
              className={styles.close}
              onClick={closeAndFocusMarker}
              aria-label="Close"
            >
              <XMarkIcon width={16} height={16} />
            </button>
            {group.items.map(({ hit, number }) => (
              <SearchEntry
                key={hit.id}
                hit={hit}
                lat={group.lat}
                lng={group.lng}
                location={group.location}
                number={number}
                showClose={false}
                onShowInList={
                  onShowInList ? () => onShowInList(hit.id) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);
/* eslint-enable react/no-unused-prop-types */

ResultMarkerGroup.displayName = "ResultMarkerGroup";
