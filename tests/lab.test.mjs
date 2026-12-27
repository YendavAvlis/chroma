import test from "node:test";
import assert from "node:assert/strict";
import {
  matches,
  lab,
  distance,
  ramp,
  ratio,
  system,
  checks,
  sheet,
  autoRoles,
  harmonize,
  contrast,
} from "../src/color.js";
import data from "../src/wada.json" with { type: "json" };
test("OKLab endpoints and neutral harmony", () => {
  assert.ok(distance("#000000", "#FFFFFF") > 0.999);
  assert.ok(Math.abs(lab("#FF0000")[0] - 0.627955) < 0.00001);
  for (const c of harmonize("#888888", "monochrome", 8))
    assert.equal(c.slice(1, 3), c.slice(3, 5));
});
test("recommendations retain locks and selected positions", () => {
  const a = ["#102030", "#C0C0C0", "#888888", "#445566"];
  for (const purpose of ["Closest", "Identity", "Editorial", "Interface"]) {
    const list = matches(data.palettes, a, 3, [0, 2], purpose);
    assert.ok(list.length);
    for (const x of list)
      for (const i of [0, 2, 3]) assert.equal(x.result[i], a[i]);
  }
});
test("tonal scales are ordered and retain the seed", () => {
  for (const { hex } of data.index) {
    const values = Object.values(ramp(hex));
    assert.ok(values.includes(hex));
    assert.ok(
      values.every((v, i) => !i || lab(v)[0] <= lab(values[i - 1])[0] + 0.0001),
    );
  }
});
test("both token sets, accessible states and export", () => {
  for (const { colors } of data.palettes.slice(0, 40)) {
    const s = system({ colors, roles: autoRoles(colors) }, true);
    assert.ok(sheet(s).includes("--primary-950"));
    for (const t of Object.values(s.themes)) {
      assert.equal(checks(t).length, 13);
      for (const { a, b, r } of checks(t)) {
        assert.equal(contrast(t[a], t[b]), r);
        assert.ok(r >= (a === "border" ? 3 : 4.5));
      }
    }
  }
});
test("display cannot round a failing pair into a pass", () =>
  assert.equal(ratio(4.499), "4.49"));
