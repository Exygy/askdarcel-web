import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import GoogleMap from "google-map-react";
import {
  useAppContext,
  useAppContextUpdater,
  SF_MAP_BOUNDS,
  SF_BOUNDING_BOX,
  COORDS_MID_SAN_FRANCISCO,
} from "utils";
import { Button } from "components/ui/inline/Button/Button";
import {
  createMapOptions,
  UserLocationMarker,
  SearchLocationMarker,
} from "components/ui/MapElements";
import "./SearchMap.scss";
import type { SearchHit } from "../../../search/types";
import config from "../../../config";
import { SearchMapActions } from "components/SearchAndBrowse/SearchResults/SearchResults";
import {
  MarkerCluster,
  ResultMarkerGroup,
  buildMarkerGroups,
  clusterMarkerGroups,
} from "./ResultMarkerGroup";
import { ClusterMarker } from "./ClusterMarker";

const MAX_ZOOM = 21;

const pixelProjector =
  (projection: google.maps.Projection, zoom: number) =>
  (lat: number, lng: number) => {
    const point = projection.fromLatLngToPoint(
      new google.maps.LatLng(lat, lng)
    );
    const scale = 2 ** zoom;
    return { x: (point?.x ?? 0) * scale, y: (point?.y ?? 0) * scale };
  };

interface SearchMapProps {
  hits: SearchHit[];
  mobileMapIsCollapsed: boolean;
  handleSearchMapAction: (searchMapAction: SearchMapActions) => void;
  customCenter?: { lat: number; lng: number } | null;
  customZoom?: number | null;
  /** Increment to trigger a fitBounds reset to the initial map view. */
  resetViewCount?: number;
  showSearchAreaButton?: boolean;
  children?: React.ReactNode;
  highlightedHitIds?: string[];
  onMarkerHover?: (hitIds: string[] | null) => void;
  onShowInList?: (hitId: string) => void;
  /** A new requestId focuses the hit's marker and opens its details. */
  showOnMapRequest?: { hitId: string; requestId: number } | null;
  /** The number of the first result on the page. */
  firstNumber?: number;
}

export const SearchMap = ({
  hits,
  mobileMapIsCollapsed,
  handleSearchMapAction,
  customCenter,
  customZoom,
  resetViewCount,
  showSearchAreaButton = true,
  children,
  highlightedHitIds = [],
  onMarkerHover,
  onShowInList,
  showOnMapRequest,
  firstNumber = 1,
}: SearchMapProps) => {
  const [googleMapObject, setMapObject] = useState<google.maps.Map | null>(
    null
  );
  const [openGroupKey, setOpenGroupKey] = useState<string | null>(null);
  const markerRefs = useRef(new Map<string, HTMLButtonElement>());
  const markerGroups = useMemo(
    () => buildMarkerGroups(hits, firstNumber),
    [hits, firstNumber]
  );
  const closeDetails = useCallback(() => setOpenGroupKey(null), []);
  const [zoom, setZoom] = useState<number | null>(null);
  const pendingFocusKey = useRef<string | null>(null);

  const clustersAtZoom = useCallback(
    (z: number): MarkerCluster[] => {
      const projection = googleMapObject?.getProjection();
      if (!projection) {
        return markerGroups.map((group) => ({
          key: group.key,
          lat: group.lat,
          lng: group.lng,
          groups: [group],
        }));
      }
      return clusterMarkerGroups(markerGroups, pixelProjector(projection, z));
    },
    [googleMapObject, markerGroups]
  );
  const clusters = useMemo(
    () => clustersAtZoom(zoom ?? 0),
    [clustersAtZoom, zoom]
  );

  const zoomToCluster = (cluster: MarkerCluster) => {
    if (!googleMapObject) return;
    const bounds = new google.maps.LatLngBounds();
    cluster.groups.forEach((g) => bounds.extend({ lat: g.lat, lng: g.lng }));
    googleMapObject.fitBounds(bounds, 80);
  };

  useEffect(() => {
    setOpenGroupKey(null);
    pendingFocusKey.current = null;
  }, [hits]);

  useEffect(() => {
    if (!showOnMapRequest) return;
    const group = markerGroups.find((g) =>
      g.items.some((item) => item.hit.id === showOnMapRequest.hitId)
    );
    if (!group) return;
    let targetZoom = zoom ?? 0;
    while (
      targetZoom < MAX_ZOOM &&
      clustersAtZoom(targetZoom).some(
        (c) => c.groups.length > 1 && c.groups.includes(group)
      )
    ) {
      targetZoom += 1;
    }
    if (zoom !== null && targetZoom > zoom)
      googleMapObject?.setZoom(targetZoom);
    googleMapObject?.panTo({ lat: group.lat, lng: group.lng });
    setOpenGroupKey(group.key);
    const marker = markerRefs.current.get(group.key);
    if (marker) requestAnimationFrame(() => marker.focus());
    else pendingFocusKey.current = group.key;
    // Only a new request should move focus, not a change of results.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOnMapRequest?.requestId]);
  const { userLocation } = useAppContext();
  const { setBoundingBox } = useAppContextUpdater();

  // Pan to custom center and zoom when they change (e.g. from distance filter)
  React.useEffect(() => {
    if (googleMapObject && customCenter) {
      googleMapObject.panTo({ lat: customCenter.lat, lng: customCenter.lng });

      // Use custom zoom if provided, otherwise zoom in by 3 levels
      if (customZoom) {
        googleMapObject.setZoom(customZoom);
      } else {
        const currentZoom = googleMapObject.getZoom() || 14;
        const newZoom = Math.min(currentZoom + 3, 18);
        googleMapObject.setZoom(newZoom);
      }

      // After pan/zoom animation completes, capture the new bounds
      const idleListener = googleMapObject.addListener("idle", () => {
        google.maps.event.removeListener(idleListener);

        const bounds = googleMapObject.getBounds();
        if (bounds) {
          const ne = bounds.getNorthEast();
          const sw = bounds.getSouthWest();
          const boundingBoxString = `${ne.lat()},${sw.lng()},${sw.lat()},${ne.lng()}`;
          setBoundingBox(boundingBoxString);
        }
      });
    }
  }, [googleMapObject, customCenter, customZoom, setBoundingBox]);

  // When resetViewCount increments, fit the map back to the full SF view.
  // Always use SF_MAP_BOUNDS directly (not previously captured rendered bounds)
  // to avoid progressive zoom-out from compounding fitBounds padding.
  React.useEffect(() => {
    if (!googleMapObject || !resetViewCount) return;

    const sfBounds = new google.maps.LatLngBounds(
      new google.maps.LatLng(SF_MAP_BOUNDS.sw.lat, SF_MAP_BOUNDS.sw.lng),
      new google.maps.LatLng(SF_MAP_BOUNDS.ne.lat, SF_MAP_BOUNDS.ne.lng)
    );
    googleMapObject.fitBounds(sfBounds);

    const idleListener = googleMapObject.addListener("idle", () => {
      google.maps.event.removeListener(idleListener);
      setBoundingBox(SF_BOUNDING_BOX);
    });
  }, [googleMapObject, resetViewCount, setBoundingBox]);

  function handleSearchThisAreaClick() {
    const map = googleMapObject;
    if (map) {
      // Get the visible bounds of the map
      const bounds = map.getBounds();
      if (bounds) {
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();

        // Format as Algolia expects: "lat1,lng1,lat2,lng2"
        // Where (lat1, lng1) is the top-left (NW) corner and (lat2, lng2) is the bottom-right (SE) corner
        const boundingBoxString = `${ne.lat()},${sw.lng()},${sw.lat()},${ne.lng()}`;

        // Update the bounding box for search (takes precedence over radius-based filtering)
        setBoundingBox(boundingBoxString);

        // NOTE: We intentionally do NOT call setAroundLatLng here.
        // Updating aroundLatLng triggers AppContext changes that feed back
        // into the geo useEffect in SearchResultsPage, contributing to
        // infinite loops. The map already knows its own center via the
        // google maps object — no need to round-trip through React state.

        // Notify SearchResultsPage component to reset pagination
        handleSearchMapAction(SearchMapActions.SearchThisArea);
      }
    } else {
      handleSearchMapAction(SearchMapActions.SearchThisArea);
    }
  }

  const isGroupHighlighted = (group: MarkerCluster["groups"][number]) =>
    group.items.some((item) => highlightedHitIds.includes(item.hit.id));

  const resultMarkers = clusters.map((cluster) => {
    if (cluster.groups.length > 1) {
      return (
        <ClusterMarker
          key={cluster.key}
          lat={cluster.lat}
          lng={cluster.lng}
          cluster={cluster}
          isHighlighted={cluster.groups.some(isGroupHighlighted)}
          onSelect={() => {
            // The marker disappears as the map zooms, without a mouse leave.
            onMarkerHover?.(null);
            zoomToCluster(cluster);
          }}
          onHover={(hitIds) => onMarkerHover?.(hitIds)}
        />
      );
    }
    const [group] = cluster.groups;
    return (
      <ResultMarkerGroup
        key={group.key}
        ref={(el) => {
          if (!el) {
            markerRefs.current.delete(group.key);
            return;
          }
          markerRefs.current.set(group.key, el);
          if (pendingFocusKey.current === group.key) {
            pendingFocusKey.current = null;
            requestAnimationFrame(() => el.focus());
          }
        }}
        lat={group.lat}
        lng={group.lng}
        group={group}
        isHighlighted={isGroupHighlighted(group)}
        isOpen={openGroupKey === group.key}
        onOpen={() => setOpenGroupKey(group.key)}
        onClose={closeDetails}
        onHover={(hitIds) => onMarkerHover?.(hitIds)}
        onShowInList={onShowInList}
      />
    );
  });

  return (
    <div className="results-map no-print">
      <h2 className="sr-only">Map of search results</h2>
      <div className="map-wrapper">
        {/* If map is being overlaid, hide the search area button. It is is neither clickable
            nor relevant in this mode.
        */}
        {showSearchAreaButton && !mobileMapIsCollapsed && (
          <Button
            addClass="searchAreaButton"
            variant="primary"
            iconName="fas fa-search"
            iconVariant="before"
            mobileFullWidth={false}
            onClick={() => handleSearchThisAreaClick()}
          >
            Search this area
          </Button>
        )}
        <GoogleMap
          bootstrapURLKeys={{
            key: config.GOOGLE_API_KEY,
            libraries: ["places"],
          }}
          defaultCenter={COORDS_MID_SAN_FRANCISCO}
          defaultZoom={11}
          onGoogleApiLoaded={({ map }) => {
            // SetMapObject shares the Google Map object across parent/sibling components
            // so that they can adjustments to markers, coordinates, layout, etc.,
            setMapObject(map);

            // Fit the map to the full SF bounding box so every user sees the
            // same geographic area on load, regardless of screen size.
            // fitBounds adjusts zoom automatically — small screens zoom out more,
            // large screens zoom in more, but all of SF is always visible.
            const sfBounds = new google.maps.LatLngBounds(
              new google.maps.LatLng(
                SF_MAP_BOUNDS.sw.lat,
                SF_MAP_BOUNDS.sw.lng
              ),
              new google.maps.LatLng(SF_MAP_BOUNDS.ne.lat, SF_MAP_BOUNDS.ne.lng)
            );
            map.fitBounds(sfBounds);

            // Every screen size starts with the same results: those in the
            // fixed San Francisco area.
            const idleListener = map.addListener("idle", () => {
              google.maps.event.removeListener(idleListener);
              setBoundingBox(SF_BOUNDING_BOX);
              handleSearchMapAction(SearchMapActions.MapInitialized);
            });
          }}
          options={createMapOptions}
          onChange={({ zoom: newZoom }) => setZoom(newZoom)}
        >
          {userLocation.inSanFrancisco && (
            <UserLocationMarker
              lat={userLocation?.coords.lat}
              lng={userLocation?.coords.lng}
              key="user-location"
            />
          )}
          {customCenter && (
            <SearchLocationMarker
              lat={customCenter.lat}
              lng={customCenter.lng}
              key="search-location"
            />
          )}
          {resultMarkers}
          {children}
        </GoogleMap>
      </div>
    </div>
  );
};
