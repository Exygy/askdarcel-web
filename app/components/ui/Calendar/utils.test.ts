import { shouldEventOccurOnDay } from "./utils";

// December 13, 2026 is a Sunday.
const day = (date: number) => new Date(2026, 11, date);

describe("shouldEventOccurOnDay", () => {
  it.each([
    ["Sa,S", 13, true],
    ["S", 13, true],
    ["Sa", 13, false],
    ["Tue-Fri", 15, true],
    ["Tue-Fri", 19, false],
    ["Tue-Sat", 19, true],
    ["M-F", 14, true],
    ["T,Th", 17, true],
  ])("%s on December %i is %s", (daysOfWeek, date, expected) => {
    expect(shouldEventOccurOnDay(daysOfWeek, day(date))).toBe(expected);
  });
});
