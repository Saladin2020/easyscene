import { describe, expect, it } from "vitest";
import { sampleDefs } from "../src/lib/sampleParts.js";
import { demoScenes } from "../src/lib/demoScenes.js";
import { composeTown, TOWN_KINDS, townSpecsFromOverworld } from "../src/shared/townGen.js";
import type { PropPart } from "../src/shared/types.js";

const defs = sampleDefs();
const parts = defs.map((d) => d.meta);
const byId = new Map(parts.map((p) => [p.id, p]));

describe("DSK-11 stays + transit annex", () => {
  it("new parts exist; stop props carry their boarding point", () => {
    for (const id of ["prop_bld_rental_row", "prop_bld_hotel", "prop_bld_school", "prop_bld_university", "prop_bus_stop_thai", "prop_songthaew_stop", "prop_fishing_boat", "prop_sea_swell", "bg_far_sea_horizon"]) expect(byId.has(id), id).toBe(true);
    const bus = byId.get("prop_bus_stop_thai") as PropPart;
    const st = byId.get("prop_songthaew_stop") as PropPart;
    expect(bus.stop).toEqual({ kind: "bus", x: 36 });
    expect(st.stop).toEqual({ kind: "songthaew", x: 36 });
    for (const id of ["prop_bld_rental_row", "prop_bld_hotel", "prop_bld_school", "prop_bld_university"]) {
      const p = byId.get(id) as PropPart;
      expect(p.width % 16, id).toBe(0);
      expect(p.height % 16, id).toBe(0);
    }
  });

  it.each(TOWN_KINDS.filter((k) => k !== "brick_city"))("%s: --stays appends a songthaew stop and somewhere to sleep or study; --more output is unchanged", (kind) => {
    const more = composeTown(parts, { id: "t", kind, seed: 4, more: true });
    const stays = composeTown(parts, { id: "t", kind, seed: 4, more: true, stays: true });
    expect(stays.warnings).toEqual([]);
    const ids = stays.scene.props.map((p) => p.part);
    expect(ids).toContain("prop_songthaew_stop");
    expect(ids.some((id) => ["prop_bld_hotel", "prop_bld_rental_row", "prop_bld_school", "prop_bld_university"].includes(id))).toBe(true);
    expect(stays.scene.width).toBeGreaterThan(more.scene.width);
    // the annex never moves the buildings --more already placed (end-of-street props like the sea edge move to the new end)
    const stayIds = new Set(stays.scene.props.map((p) => `${p.part}@${p.x},${p.y}`));
    for (const p of more.scene.props.filter((q) => q.part.startsWith("prop_bld_"))) expect(stayIds.has(`${p.part}@${p.x},${p.y}`), p.part).toBe(true);
  });

  it("overworld towns pass `stays` through", () => {
    const { specs } = townSpecsFromOverworld({ id: "w", overworld: { towns: [{ id: "a", kind: "thai_town", scene: "town_a", stays: true }] } });
    expect(specs[0].stays).toBe(true);
  });

  it("ships the pier boat and open-sea scenes", () => {
    const ids = demoScenes(parts).map((s) => s.id);
    expect(ids).toContain("sea_trip");
    expect(ids).toContain("pier_boat");
  });
});
