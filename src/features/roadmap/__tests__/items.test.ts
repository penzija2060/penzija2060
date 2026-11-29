import { sampleData } from "@/features/sample/sample.server";
import { must } from "@/test/must";

import { LIVE_PROGRESS } from "../data/live";
import { ROADMAP_SEED } from "../data/seed";
import { byLaneAndOrder, toRoadmapItem, withLiveProgress } from "../utils/items";

const items = sampleData.roadmap.map(toRoadmapItem).sort(byLaneAndOrder);
const find = (list: typeof items, key: string) =>
  must(
    list.find((item) => item.key === key),
    key,
  );

describe("LIVE_PROGRESS", () => {
  it("names the 1.000-supporters, 10-organisations and 61-MPs milestones, by their keys", () => {
    const target = (key: string) => {
      const item = ROADMAP_SEED.find((seed) => seed.key === key);
      return item?.kind === "milestone" ? item.target : undefined;
    };

    expect(
      Object.fromEntries(Object.entries(LIVE_PROGRESS).map(([k, s]) => [s, target(k)])),
    ).toEqual({ supporters: 1000, organisations: 10, mps: 61 });
  });
});

describe("withLiveProgress", () => {
  const counts = { supporters: 3, organisations: 1, mps: 7 };

  it("sets the three counted milestones' progress to the live counts", () => {
    const live = withLiveProgress(items, counts);

    expect(find(live, "milestone-2").progress).toBe(3);
    expect(find(live, "milestone-4").progress).toBe(1);
    expect(find(live, "milestone-5").progress).toBe(7);
  });

  it("ignores what the table stored for them, however large", () => {
    const stored = items.map((item) =>
      item.key === "milestone-2" ? { ...item, progress: 1000 } : item,
    );

    expect(find(withLiveProgress(stored, counts), "milestone-2").progress).toBe(3);
  });

  it("shows a count that has not started as a zero of the target, not as no progress at all", () => {
    const bare = items.map(({ progress: _progress, ...item }) => item);

    expect(
      find(withLiveProgress(bare, { supporters: 0, organisations: 0, mps: 0 }), "milestone-4"),
    ).toMatchObject({ progress: 0, target: 10 });
  });

  it("leaves every other item as it was, and does not change the list it was given", () => {
    const live = withLiveProgress(items, counts);

    expect(live).toHaveLength(items.length);
    for (const item of items) {
      if (item.key in LIVE_PROGRESS) continue;
      expect(find(live, item.key)).toEqual(item);
    }
    expect(find(items, "milestone-2").progress).toBe(0);
  });
});
