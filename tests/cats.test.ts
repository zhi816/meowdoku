import { describe, expect, it } from "vitest";
import { FUR_COLORS, PRESETS, migrateCat } from "../src/cats/presets";

describe("saved cats from the pastel version", () => {
  it("swap old starter cats for the new doodle presets, keeping the name", () => {
    const c = migrateCat({ id: "mochi", name: "阿糰", fur: "#fbf5ec", eyes: "sparkle" as never, accessory: "tiara" as never });
    expect(c.species).toBe("cat");
    expect(c.name).toBe("阿糰");
    expect(c.eyes).toBe(PRESETS[0]!.eyes);
  });

  it("snap a custom pink cat onto the muted palette", () => {
    const c = migrateCat({ id: "cat-x", name: "粉粉", fur: "#ffd9df", pattern: "hearts" as never, eyes: "gem" as never, accessory: "pearls" as never });
    expect(FUR_COLORS).toContain(c.fur);
    expect(c.pattern).toBe("solid");
    expect(c.eyes).toBe("bean");
    expect(c.accessory).toBe("none");
  });
});
