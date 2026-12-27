import { converter } from "culori";
import {
  hexToRgb,
  rgbToHsl,
  rgbToHex,
  lab,
  distance,
  contrast,
  validatePalette,
  system,
} from "./color.js";
const cie = converter("lab"),
  lch = converter("oklch");
export function values(c) {
  const rgb = hexToRgb(c),
    [r, g, b] = rgb.map((n) => n / 255),
    v = Math.max(r, g, b),
    a = cie(c),
    o = lch(c);
  return {
    HEX: c,
    RGB: rgb.join(" "),
    HSL: rgbToHsl(rgb)
      .map((n, i) => Math.round(n) + (i ? "%" : "°"))
      .join(" "),
    OKLCH: [o.l.toFixed(3), o.c.toFixed(3), (o.h || 0).toFixed(1) + "°"].join(
      " ",
    ),
    "Lab D50": [a.l, a.a, a.b].map((n) => n.toFixed(1)).join(" "),
    "CMYK est.": (v ? [1 - r / v, 1 - g / v, 1 - b / v, 1 - v] : [0, 0, 0, 1])
      .map((n) => Math.round(100 * n) + "%")
      .join(" "),
  };
}
export function adobe(colors, ase) {
  const bytes = [],
    word = (n) => bytes.push((n >> 8) & 255, n & 255),
    long = (n) => {
      word(n >>> 16);
      word(n);
    },
    ascii = (s) => bytes.push(...new TextEncoder().encode(s));
  if (!ase) {
    word(1);
    word(colors.length);
    for (const c of colors) {
      word(0);
      hexToRgb(c).forEach((n) => word(n * 257));
      word(0);
    }
  } else {
    ascii("ASEF");
    word(1);
    word(0);
    long(colors.length);
    for (const c of colors) {
      word(1);
      long(2 + 2 * (c.length + 1) + 4 + 12 + 2);
      word(c.length + 1);
      for (const ch of c) word(ch.charCodeAt(0));
      word(0);
      ascii("RGB ");
      for (const n of hexToRgb(c)) {
        let buf = new ArrayBuffer(4);
        new DataView(buf).setFloat32(0, n / 255);
        bytes.push(...new Uint8Array(buf));
      }
      word(2);
    }
  }
  return new Uint8Array(bytes);
}
export function tokenFile(p, kind) {
  const entries = [
    ...p.colors.map((c, i) => ["swatch-" + (i + 1), c]),
    ...Object.entries(p.roles).map(([k, i]) => [k, p.colors[i]]),
    ...Object.entries(system(p).scales).flatMap(([k, s]) =>
      Object.entries(s).map(([n, c]) => [k + "-" + n, c]),
    ),
  ];
  switch (kind) {
    case "ASE":
    case "ACO":
      return adobe(p.colors, kind === "ASE");
    case "GPL":
      return (
        "GIMP Palette\nName: Chroma\nColumns: " +
        p.colors.length +
        "\n#\n" +
        p.colors.map((c) => hexToRgb(c).join(" ") + " " + c).join("\n") +
        "\n"
      );
    case "SCSS":
      return entries.map(([k, c]) => "$" + k + ": " + c + ";").join("\n");
    case "Tailwind":
      return (
        "@theme {\n" +
        entries.map(([k, c]) => "  --color-" + k + ": " + c + ";").join("\n") +
        "\n}"
      );
    case "Figma":
      return JSON.stringify(
        Object.fromEntries(
          entries.map(([k, c]) => [
            k,
            {
              $type: "color",
              $value: {
                colorSpace: "srgb",
                components: hexToRgb(c).map((n) => n / 255),
                alpha: 1,
                hex: c,
              },
            },
          ]),
        ),
        null,
        2,
      );
  }
}
export function sample(data, count, mode) {
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 150) continue;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]],
      key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4),
      z = buckets.get(key) || [0, 0, 0, 0];
    z[0] += r;
    z[1] += g;
    z[2] += b;
    z[3]++;
    buckets.set(key, z);
  }
  const ordered = [...buckets.values()]
    .map(([r, g, b, n]) => {
      let c = rgbToHex([r / n, g / n, b / n]),
        [l, a, d] = lab(c),
        sat = Math.hypot(a, d);
      return {
        c,
        n,
        score:
          ({ Vibrant: sat, Muted: -sat, Light: l, Dark: -l }[mode] ?? 0) +
          0.012 * Math.log(n),
      };
    })
    .sort((a, b) => b.score - a.score);
  const out = [];
  for (const { c } of ordered)
    if (out.every((x) => distance(c, x) > 0.065)) {
      out.push(c);
      if (out.length === count) break;
    }
  return out;
}
export function validateProjects(list = []) {
  if (!Array.isArray(list)) throw Error("Invalid projects");
  return list.map((x) => {
    if (
      !x ||
      !["id", "client", "name", "notes"].every(
        (k) => typeof x[k] === "string",
      ) ||
      !Array.isArray(x.items)
    )
      throw Error("Invalid project");
    const items = x.items.map((y) => {
      let p = validatePalette(y);
      if (!p) throw Error("Invalid project palette");
      return {
        ...p,
        pinned: !!y.pinned,
        note: String(y.note || "").slice(0, 1000),
      };
    });
    return {
      id: x.id,
      client: x.client.slice(0, 80),
      name: x.name.slice(0, 80),
      notes: x.notes.slice(0, 3000),
      items,
    };
  });
}
export function guide(p) {
  return (
    Object.entries(p.roles)
      .map(([k, i]) => k + " " + p.colors[i])
      .join("   /   ") +
    "   ·   Text contrast " +
    Math.floor(
      100 * contrast(p.colors[p.roles.text], p.colors[p.roles.background]),
    ) /
      100 +
    ":1"
  );
}
