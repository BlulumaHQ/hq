import { describe, expect, it } from "vitest";
import { STATIONS, poseFor, refPath, stationState } from "@/data/office";

const now = Date.parse("2026-11-29T12:00:00Z");
const design = { id: "design", agents: ["pixel"] };

describe("office station state", () => {
  it("is idle with no tasks and no recent runs", () => {
    expect(stationState(design, [], 0, 0, now)).toEqual({ state: "idle", open: 0, review: 0 });
  });
  it("is working when a task is queued or a run finished in the last 30 min", () => {
    expect(stationState(design, [{ station: "design", status: "queued" }], 0, 0, now).state).toBe("working");
    expect(stationState(design, [], now - 10 * 60_000, 0, now).state).toBe("working");
    expect(stationState(design, [], now - 40 * 60_000, 0, now).state).toBe("idle");
  });
  it("waiting for approval beats working, and ignores other stations and finished tasks", () => {
    const tasks = [
      { station: "design", status: "queued" as const },
      { station: "design", status: "review" as const },
      { station: "marketing", status: "review" as const },
      { station: "design", status: "approved" as const },
    ];
    expect(stationState(design, tasks, 0, 0, now)).toEqual({ state: "waiting", open: 1, review: 1 });
  });
  it("Atlas waits when the morning report has open decisions", () => {
    expect(stationState({ id: "atlas", agents: [] }, [], 0, 3, now)).toEqual({ state: "waiting", open: 0, review: 3 });
    expect(stationState(design, [], 0, 3, now).state).toBe("idle");
  });
  it("maps state to pose", () => {
    expect(poseFor("idle")).toBe("idle");
    expect(poseFor("working")).toBe("working");
    expect(poseFor("waiting")).toBe("waiting");
  });
});

describe("office config", () => {
  it("has 12 stations with unique ids and colours, and only 設計部 takes drops", () => {
    expect(STATIONS).toHaveLength(12);
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(12);
    expect(new Set(STATIONS.map((s) => s.accent)).size).toBe(12);
    expect(STATIONS.filter((s) => s.drop).map((s) => s.id)).toEqual(["design"]);
  });
  it("builds safe storage paths for dropped files", () => {
    expect(refPath("我的 logo.JPEG", 1, 0.5)).toMatch(/^refs\/1-[a-z0-9]+\.jpg$/);
    expect(refPath("evil.html", 1, 0.5)).toMatch(/\.png$/);
  });
});
