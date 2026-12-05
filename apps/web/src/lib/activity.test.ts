import { describe, expect, it } from "vitest";
import { ACTIVITY_WEEKS, buildActivityCalendar, layoutActivityGrid } from "./activity";

const NOW = Date.parse("2026-12-05T12:00:00Z"); // a Saturday

describe("activity calendar", () => {
  it("counts passes per UTC day and ignores anything outside the window", () => {
    const calendar = buildActivityCalendar(
      [
        "2026-12-05T01:00:00Z",
        "2026-12-05T23:00:00Z",
        "2026-12-04T10:00:00Z",
        "2024-01-01T00:00:00Z",
        "not-a-date",
      ],
      NOW
    );
    expect(calendar.days).toEqual({ "2026-12-05": 2, "2026-12-04": 1 });
    expect(calendar.total).toBe(3);
    expect(calendar.activeDays).toBe(2);
  });

  it("lays out full weeks ending on the current week with relative levels", () => {
    const calendar = buildActivityCalendar(
      [
        "2026-12-05T01:00:00Z",
        "2026-12-05T02:00:00Z",
        "2026-12-05T03:00:00Z",
        "2026-12-05T04:00:00Z",
        "2026-12-01T01:00:00Z",
      ],
      NOW
    );
    const { weeks, months } = layoutActivityGrid(calendar, NOW);
    expect(weeks).toHaveLength(ACTIVITY_WEEKS);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    const last = weeks[weeks.length - 1]!;
    expect(last[6]).toMatchObject({ key: "2026-12-05", count: 4, level: 4, future: false });
    expect(last[2]).toMatchObject({ key: "2026-12-01", count: 1, level: 1 });
    expect(last[0]!.key).toBe("2026-11-29");
    expect(months.length).toBeGreaterThanOrEqual(11);
  });

  it("marks days after today as future", () => {
    const wednesday = Date.parse("2026-12-02T12:00:00Z");
    const { weeks } = layoutActivityGrid(buildActivityCalendar([], wednesday), wednesday);
    const last = weeks[weeks.length - 1]!;
    expect(last.map((c) => c.future)).toEqual([false, false, false, false, true, true, true]);
  });
});
