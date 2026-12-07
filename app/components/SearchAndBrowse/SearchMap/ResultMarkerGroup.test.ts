import type { SearchHit } from "../../../search/types";
import {
  buildMarkerGroups,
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
  const hits = [
    hit("1", "Academic Club", [grattan]),
    hit("2", "Enrichment", [seventh, leland]),
    hit("3", "Tutoring", [leland]),
  ];
  const groups = buildMarkerGroups(hits);

  it("numbers results by their position on the page", () => {
    expect(groups[0].items).toEqual([{ hit: hits[0], number: 1 }]);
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
