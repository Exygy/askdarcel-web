import React from "react";
import classNames from "classnames";
import stackedPins from "assets/img/markers/stacked-pins.svg";
import { MarkerCluster, clusterNumbers } from "./ResultMarkerGroup";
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
  // A list of numbers is reserved for results at the same address, so a
  // group always shows its count.
  const count = clusterNumbers(cluster).length;
  const hitIds = cluster.groups.flatMap((g) => g.items.map((i) => i.hit.id));

  return (
    <button
      type="button"
      className={classNames(styles.cluster, {
        [styles.highlighted]: isHighlighted,
      })}
      aria-label={
        count === 1
          ? `1 result at ${cluster.groups.length} locations. Select to zoom in.`
          : `Group of ${count} results. Select to zoom in.`
      }
      onClick={onSelect}
      onMouseEnter={() => onHover(hitIds)}
      onMouseLeave={() => onHover(null)}
    >
      <img className={styles.icon} src={stackedPins} alt="" />
      <span aria-hidden="true">{count}</span>
    </button>
  );
};
/* eslint-enable react/no-unused-prop-types */
