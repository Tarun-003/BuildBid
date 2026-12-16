import { describe, expect, it } from "vitest";
import {
  PHASE_NAMES,
  SEED_PROJECTS,
  canRelease,
  createDefaultPhases,
  generateProjectSlug,
  projectedHandover,
  setPhasePercent,
  totalBudget,
  type Project,
} from "../lib/construction";

const gv = SEED_PROJECTS[0] as Project;
const hz = SEED_PROJECTS[1] as Project;

describe("construction rules", () => {
  it("projected handover shifts by phase slip plus approved change-order days", () => {
    // Foundation ended 7 days late, approved CO adds 10 days; pending CO ignored.
    expect(projectedHandover(gv)).toBe("2027-07-17");
  });
  it("a later slipping phase moves handover further", () => {
    const p = {
      ...gv,
      phases: gv.phases.map((ph, i) =>
        i === 2 ? { ...ph, actualEnd: "2027-01-04", percent: 100 } : ph,
      ),
    };
    expect(projectedHandover(p)).toBe("2027-07-25"); // 15 days late + 10
  });
  it("budget = base + finish add-ons + approved change orders", () => {
    expect(totalBudget(gv)).toBe(8500000 + 285000 + 185000);
  });
  it("only a 100% spec house can be released for bid", () => {
    expect(canRelease(hz)).toBe(true);
    expect(canRelease(gv)).toBe(false);
    expect(canRelease(setPhasePercent(hz, 6, 90, "2026-12-06"))).toBe(false);
  });
  it("marking a phase 100% records today as actual end", () => {
    const p = setPhasePercent(gv, 2, 100, "2026-12-06");
    expect(p.phases[2]?.actualEnd).toBe("2026-12-06");
  });
  it("creates 7 default phases and deduplicates project slugs", () => {
    const phases = createDefaultPhases("2026-12-01", "2027-06-01");
    expect(phases).toHaveLength(PHASE_NAMES.length);
    expect(phases[0]?.plannedStart).toBe("2026-12-01");
    expect(phases[phases.length - 1]?.plannedEnd).toBe("2027-06-01");
    expect(phases.every((ph) => ph.percent === 0 && ph.actualStart === null)).toBe(true);

    expect(generateProjectSlug("Oakridge Villa - Plot 7", [])).toBe("oakridge-villa-plot-7");
    expect(generateProjectSlug("Oakridge Villa - Plot 7", ["oakridge-villa-plot-7"])).toBe(
      "oakridge-villa-plot-7-2",
    );
  });
});
