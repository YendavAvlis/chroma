import test from "node:test";
import assert from "node:assert/strict";
import { tokenFile, values, sample, validateProjects } from "../src/tools.js";
const p = {
  colors: ["#010203", "#FFFFFF", "#000000"],
  roles: { background: 1, text: 2, primary: 0, accent: 1 },
  id: "sample",
};
test("Adobe swatch payloads have big endian records", () => {
  let a = new DataView(tokenFile(p, "ASE").buffer),
    i = 12;
  assert.equal(a.getUint32(0), 0x41534546);
  assert.equal(a.getUint32(8), 3);
  for (let n = 0; n < 3; n++) {
    assert.equal(a.getUint16(i), 1);
    i += 6 + a.getUint32(i + 2);
  }
  assert.equal(i, a.byteLength);
  const b = new DataView(tokenFile(p, "ACO").buffer);
  assert.equal(b.getUint16(2), 3);
  assert.equal(b.getUint16(6), 257);
  assert.equal(b.byteLength, 34);
});
test("color output formats use the requested spaces", () => {
  assert.equal(values("#000000")["CMYK est."], "0% 0% 0% 100%");
  assert.ok(values("#FFFFFF")["Lab D50"].startsWith("100.0"));
  assert.deepEqual(
    JSON.parse(tokenFile(p, "Figma")).primary.$value.components,
    [1 / 255, 2 / 255, 3 / 255],
  );
  assert.match(tokenFile(p, "Tailwind"), /--color-primary: #010203/);
  assert.match(tokenFile(p, "SCSS"), /\$primary: #010203/);
  assert.match(tokenFile(p, "GPL"), /1 2 3 #010203/);
});
test("extraction merges near duplicates and excludes transparency", () => {
  const pixels = [
    255, 0, 0, 255, 253, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0,
  ];
  assert.deepEqual(sample(pixels, 5, "Light"), ["#FFFFFF", "#FE0000"]);
  assert.equal(sample(pixels, 2, "Vibrant")[0], "#FE0000");
});
test("project backup validation accepts v1 and rejects malformed snapshots", () => {
  assert.deepEqual(validateProjects(), []);
  const pr = { client: "A", name: "B", id: "test", notes: "abc", items: [p] };
  assert.deepEqual(validateProjects([pr])[0].items[0].colors, p.colors);
  assert.throws(() => validateProjects([{ ...pr, items: [{}] }]));
});
