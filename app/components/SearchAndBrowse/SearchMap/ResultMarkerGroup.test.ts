import type { SearchHit } from "../../../search/types";
import {
  buildMarkerGroups,
  clusterMarkerGroups,
  clusterNumbers,
  markerAriaLabel,
  markerLabel,
} from "./ResultMarkerGroup";

const location = (id: string, lat: string, long: string, street: string) => ({
  id,
  lat,
  long,
  label: street,
  address: {
    address_1: street,
    city: "San Francisco",
    state_province: "CA",
    latitude: lat,
    longitude: long,
  },
});

const hit = (
  id: string,
  name: string,
  locations: ReturnType<typeof location>[]
) => ({ id, name, type: "service", locations } as unknown as SearchHit);

const grattan = location("a", "37.76", "-122.45", "165 Grattan Street");
const leland = location("b", "37.71", "-122.40", "73 Leland Ave");
const seventh = location("c", "37.78", "-122.41", "154 7th St");

describe("buildMarkerGroups", () => {
  it("gives one pin to results within a few meters of each other", () => {
    // About 1.3 m apart, as two locations in the index are.
    const near = location("d", "37.784979", "-122.414157", "1 Main St");
    const nearby = location("e", "37.784988", "-122.414148", "1 Main St");
    const [group, ...others] = buildMarkerGroups([
      hit("1", "Food Pantry", [near]),
      hit("2", "Tutoring", [nearby]),
    ]);
    expect(others).toEqual([]);
    expect(group.items.map((item) => item.number)).toEqual([1, 2]);
  });

  const hits = [
    hit("1", "Academic Club", [grattan]),
    hit("2", "Enrichment", [seventh, leland]),
    hit("3", "Tutoring", [leland]),
  ];
  const groups = buildMarkerGroups(hits);

  it("numbers results by their position on the page", () => {
    expect(groups[0].items).toEqual([{ hit: hits[0], number: 1 }]);
  });

  it("continues the numbering on later pages", () => {
    const page2 = buildMarkerGroups(hits, 21);
    expect(page2.map((g) => g.items.map((item) => item.number))).toEqual([
      [21],
      [22],
      [22, 23],
    ]);
  });

  it("gives a result with several locations a marker at each", () => {
    const withTwo = groups.filter((g) =>
      g.items.some((item) => item.hit.id === "2")
    );
    expect(withTwo).toHaveLength(2);
  });

  it("shares one marker between results at the same location", () => {
    const shared = groups.find((g) => g.location.id === "b");
    expect(shared?.items.map((item) => item.number)).toEqual([2, 3]);
  });

  it("orders markers by their lowest result number", () => {
    expect(groups.map((g) => g.items[0].number)).toEqual([1, 2, 2]);
  });
});

describe("markerLabel", () => {
  it("shows up to two numbers", () => {
    expect(markerLabel([4])).toBe("4");
    expect(markerLabel([3, 5])).toBe("3, 5");
  });

  it("counts the numbers that don't fit", () => {
    expect(markerLabel([3, 5, 12, 14])).toBe("3, 5 +2");
    expect(markerLabel([17, 18, 19, 20])).toBe("17, 18 +2");
  });

  it("shows one number when two three-digit numbers don't fit", () => {
    expect(markerLabel([101, 102])).toBe("101, 102");
    expect(markerLabel([101, 102, 115])).toBe("101 +2");
  });
});

describe("markerAriaLabel", () => {
  it("names the result and its address", () => {
    const [group] = buildMarkerGroups([hit("1", "Academic Club", [grattan])]);
    expect(markerAriaLabel(group)).toBe(
      "Result 1, Academic Club, 165 Grattan Street"
    );
  });

  it("names every result at a shared address", () => {
    const [group] = buildMarkerGroups([
      hit("1", "Tutoring", [leland]),
      hit("2", "Mentoring", [leland]),
    ]);
    expect(markerAriaLabel(group)).toBe(
      "Results 1 and 2, Tutoring and Mentoring, 73 Leland Ave"
    );
  });
});

describe("clusterMarkerGroups", () => {
  // One degree is 1,000 pixels, so pixel distances are easy to read.
  const toPixel = (lat: number, lng: number) => ({
    x: lng * 1000,
    y: -lat * 1000,
  });
  const at = (id: string, lat: number, lng: number) =>
    location(id, String(lat), String(lng), `${id} Street`);

  it("combines markers that would overlap", () => {
    const groups = buildMarkerGroups([
      hit("1", "One", [at("a", 0, 0)]),
      hit("2", "Two", [at("b", 0.01, 0.02)]),
    ]);
    const clusters = clusterMarkerGroups(groups, toPixel);
    expect(clusters).toHaveLength(1);
    expect(clusterNumbers(clusters[0])).toEqual([1, 2]);
  });

  it("keeps markers apart when they don't overlap", () => {
    const groups = buildMarkerGroups([
      hit("1", "One", [at("a", 0, 0)]),
      hit("2", "Two", [at("b", 0, 0.04)]),
      hit("3", "Three", [at("c", 0.05, 0)]),
    ]);
    expect(clusterMarkerGroups(groups, toPixel)).toHaveLength(3);
  });

  it("counts a result with two nearby locations once", () => {
    const groups = buildMarkerGroups([
      hit("1", "One", [at("a", 0, 0), at("b", 0.01, 0)]),
      hit("2", "Two", [at("c", 0, 0.01)]),
    ]);
    const [cluster] = clusterMarkerGroups(groups, toPixel);
    expect(clusterNumbers(cluster)).toEqual([1, 2]);
  });
});
