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

// Locations this close can't be told apart at the map's highest zoom, so
// their results share a pin.
const SAME_PLACE_METERS = 4;

const metersBetween = (
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
) =>
  Math.hypot(
    (a.lat - b.lat) * 111320,
    (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180)
  );

type LocationEntries = ReturnType<typeof groupHitsByLocation>[string];

/** `firstNumber` is the number of the first result on the page. */
export const buildMarkerGroups = (
  hits: SearchHit[],
  firstNumber = 1
): MarkerGroup[] => {
  const numberByHitId = new Map(
    hits.map((hit, i) => [hit.id, firstNumber + i])
  );
  const places: {
    key: string;
    lat: number;
    lng: number;
    entries: LocationEntries;
  }[] = [];
  Object.entries(groupHitsByLocation(hits)).forEach(([key, entries]) => {
    const point = {
      lat: Number(entries[0].location.lat),
      lng: Number(entries[0].location.long),
    };
    const place = places.find(
      (p) => metersBetween(p, point) < SAME_PLACE_METERS
    );
    if (place) place.entries.push(...entries);
    else places.push({ key, ...point, entries: [...entries] });
  });
  return places
    .map(({ key, lat, lng, entries }) => {
      const seen = new Set<string>();
      const items = entries
        .filter(({ hit }) => !seen.has(hit.id) && seen.add(hit.id))
        .map(({ hit }) => ({ hit, number: numberByHitId.get(hit.id) ?? 0 }))
        .sort((a, b) => a.number - b.number);
      return {
        key,
        lat,
        lng,
        location: entries[0].location as Location,
        items,
      };
    })
    .sort((a, b) => a.items[0].number - b.items[0].number);
};

export const joinWithAnd = (parts: string[]) =>
  parts.length < 2
    ? parts.join("")
    : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

// The wide marker fits about nine characters, such as "17, 18 +2". Longer
// labels, from three-digit numbers on later pages, show one number.
export const markerLabel = (numbers: number[]) => {
  const label =
    numbers.length <= 2
      ? numbers.join(", ")
      : `${numbers.slice(0, 2).join(", ")} +${numbers.length - 2}`;
  return label.length <= 9 ? label : `${numbers[0]} +${numbers.length - 1}`;
};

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

export interface MarkerCluster {
  key: string;
  lat: number;
  lng: number;
  groups: MarkerGroup[];
}

// Matches the wide marker in ResultMarker, used for labels over 2 characters.
const markerBox = (group: MarkerGroup) =>
  markerLabel(group.items.map((item) => item.number)).length > 2
    ? { w: 66, h: 40 }
    : { w: 32, h: 43 };

export const clusterMarkerGroups = (
  groups: MarkerGroup[],
  toPixel: (lat: number, lng: number) => { x: number; y: number }
): MarkerCluster[] => {
  type Placed = {
    group: MarkerGroup;
    x: number;
    y: number;
    w: number;
    h: number;
  };
  const overlaps = (a: Placed, b: Placed) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y - a.h < b.y && b.y - b.h < a.y;

  const clusters: Placed[][] = [];
  groups.forEach((group) => {
    const placed = {
      group,
      ...toPixel(group.lat, group.lng),
      ...markerBox(group),
    };
    const cluster = clusters.find((c) => c.some((p) => overlaps(p, placed)));
    if (cluster) cluster.push(placed);
    else clusters.push([placed]);
  });

  return clusters.map((cluster) => ({
    key: cluster.map((p) => p.group.key).join("|"),
    lat: cluster.reduce((sum, p) => sum + p.group.lat, 0) / cluster.length,
    lng: cluster.reduce((sum, p) => sum + p.group.lng, 0) / cluster.length,
    groups: cluster.map((p) => p.group),
  }));
};

export const clusterNumbers = (cluster: MarkerCluster) =>
  Array.from(
    new Set(cluster.groups.flatMap((g) => g.items.map((item) => item.number)))
  ).sort((a, b) => a - b);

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
