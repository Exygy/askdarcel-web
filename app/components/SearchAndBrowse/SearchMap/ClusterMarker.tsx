import React from "react";
import classNames from "classnames";
import stackedPins from "assets/img/markers/stacked-pins.svg";
import {
  MarkerCluster,
  clusterNumbers,
  joinWithAnd,
} from "./ResultMarkerGroup";
import styles from "./ClusterMarker.module.scss";

interface ClusterMarkerProps {
  // google-map-react reads lat and lng from its children's props.
  lat: number;
  lng: number;
  cluster: MarkerCluster;
  isHighlighted: boolean;
  onSelect: () => void;
  onHover: (hitIds: string[] | null) => void;
}

/* eslint-disable react/no-unused-prop-types */
export const ClusterMarker = ({
  cluster,
  isHighlighted,
  onSelect,
  onHover,
}: ClusterMarkerProps) => {
  const numbers = clusterNumbers(cluster);
  const isSmall = numbers.length <= 3;
  const ariaLabel = isSmall
    ? `Results ${joinWithAnd(numbers.map(String))}. Select to zoom in.`
    : `Group of ${numbers.length} results. Select to zoom in.`;
  const hitIds = cluster.groups.flatMap((g) => g.items.map((i) => i.hit.id));

  return (
    <button
      type="button"
      className={classNames(styles.cluster, {
        [styles.highlighted]: isHighlighted,
      })}
      aria-label={ariaLabel}
      onClick={onSelect}
      onMouseEnter={() => onHover(hitIds)}
      onMouseLeave={() => onHover(null)}
    >
      {!isSmall && <img className={styles.icon} src={stackedPins} alt="" />}
      <span aria-hidden="true">
        {isSmall ? numbers.join(", ") : numbers.length}
      </span>
    </button>
  );
};
/* eslint-enable react/no-unused-prop-types */
