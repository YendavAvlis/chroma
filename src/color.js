export const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n));
export const validHex = (v) =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export function normalizeHex(v) {
  if (typeof v !== "string") return null;
  let s = v.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s))
    s = s
      .split("")
      .map((c) => c + c)
      .join("");
  return /^[0-9a-f]{6}$/i.test(s) ? "#" + s.toUpperCase() : null;
}
export function hexToRgb(h) {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function rgbToHex(rgb) {
  return (
    "#" +
    rgb
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}
export function rgbToHsl(rgb) {
  let [r, g, b] = rgb.map((v) => v / 255),
    max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 2,
    h = 0,
    s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d) % 6;
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h = (h * 60 + 360) % 360;
  }
  return [h, s * 100, l * 100];
}
export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s) / 100;
  l = clamp(l) / 100;
  let c = (1 - Math.abs(2 * l - 1)) * s,
    x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
    m = l - c / 2;
  let a =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return rgbToHex(a.map((n) => (n + m) * 255));
}
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function bestText(bg) {
  return contrast(bg, "#FFFFFF") >= contrast(bg, "#000000")
    ? "#FFFFFF"
    : "#000000";
}
export function accessibleText(bg, preferred, threshold = 4.5) {
  if (contrast(bg, preferred) >= threshold) return preferred;
  const [h, s, l] = rgbToHsl(hexToRgb(preferred));
  let best = null,
    dist = Infinity;
  for (let n = 0; n <= 100; n++) {
    const color = hslToHex(h, s, n);
    if (contrast(bg, color) >= threshold && Math.abs(n - l) < dist) {
      best = color;
      dist = Math.abs(n - l);
    }
  }
  return best || bestText(bg);
}
export function harmonize(base, mode, count) {
  let [h, s, l] = rgbToHsl(hexToRgb(base));
  const modes = {
    analogous: [0, -30, 30, -60, 60, -15, 15, 45],
    complementary: [0, 180, 180, 0, 180, 0, 180, 0],
    split: [0, 150, 210, 30, 330, 170, 190, 0],
    triadic: [0, 120, 240, 120, 240, 0, 120, 240],
    tetradic: [0, 90, 180, 270, 45, 135, 225, 315],
    monochrome: [0, 0, 0, 0, 0, 0, 0, 0],
    wada: [0, 155, 30, 210, 65, 185, 280, 110],
  };
  let offsets = modes[mode] || modes.analogous;
  return Array.from({ length: count }, (_, i) => {
    if (i === 0) return base;
    let sl =
      mode === "wada"
        ? [42, 68, 79, 25, 60, 35, 75, 50][i]
        : mode === "monochrome"
          ? [l, 18, 34, 68, 82, 48, 58, 91][i]
          : [l, Math.max(l - 18, 17), Math.min(l + 21, 83), 48, 73, 28, 57, 41][
              i
            ];
    let sat =
      mode === "monochrome" && s < 1
        ? 0
        : mode === "wada"
          ? [s, 46, 29, 52, 65, 38, 47, 72][i]
          : clamp(s + (i % 2 === 0 ? -14 : 8), 16, 90);
    return hslToHex(h + offsets[i], sat, sl);
  });
}
export function paletteMetrics(colors) {
  let pairs = [];
  for (let i = 0; i < colors.length; i++)
    for (let j = i + 1; j < colors.length; j++)
      pairs.push({ i, j, ratio: contrast(colors[i], colors[j]) });
  return {
    pairs,
    passing: pairs.filter((p) => p.ratio >= 4.5).length,
    max: pairs.reduce((v, p) => Math.max(v, p.ratio), 1),
  };
}
export function normalizeWeights(weights, n) {
  const a = Array.from({ length: n }, (_, i) =>
    Math.max(0, Number(weights?.[i]) || 0),
  );
  let sum = a.reduce((x, y) => x + y, 0);
  if (!sum) return Array(n).fill(100 / n);
  return a.map((v) => (100 * v) / sum);
}
export function presetWeights(n, preset) {
  if (preset === "equal") return Array(n).fill(100 / n);
  if (n === 2) return preset === "minimal" ? [90, 10] : [70, 30];
  if (n === 3) return preset === "minimal" ? [80, 15, 5] : [60, 30, 10];
  if (n === 4) return preset === "minimal" ? [80, 10, 7, 3] : [60, 25, 10, 5];
  return preset === "minimal"
    ? [75, ...Array(n - 1).fill(25 / (n - 1))]
    : [60, ...Array(n - 1).fill(40 / (n - 1))];
}
export function autoRoles(colors) {
  let order = colors
      .map((c, i) => ({ i, l: luminance(c) }))
      .sort((a, b) => b.l - a.l),
    bg = order[0].i,
    text = order.at(-1).i,
    others = order.filter((o) => o.i !== bg && o.i !== text);
  return {
    background: bg,
    text,
    primary: others.at(-1)?.i ?? text,
    accent: others[0]?.i ?? bg,
  };
}
export function nearestIndex(hex, index) {
  let p = lab(hex);
  return index
    .map((c) => ({
      c,
      d: lab(c.hex).reduce((s, v, i) => s + (v - p[i]) ** 2, 0),
    }))
    .sort((a, b) => a.d - b.d)[0]?.c;
}
export function mix(a, b, t) {
  const r = hexToRgb(a),
    s = hexToRgb(b);
  return rgbToHex(r.map((v, i) => v + (s[i] - v) * t));
}
export function validatePalette(p) {
  if (
    !p ||
    typeof p !== "object" ||
    !Array.isArray(p.colors) ||
    p.colors.length < 2 ||
    p.colors.length > 8 ||
    !p.colors.every(validHex)
  )
    return null;
  const colors = p.colors.map((c) => c.toUpperCase());
  const roles = { ...autoRoles(colors) };
  for (const key of Object.keys(roles)) {
    if (
      Number.isInteger(p.roles?.[key]) &&
      p.roles[key] >= 0 &&
      p.roles[key] < colors.length
    )
      roles[key] = p.roles[key];
  }
  return {
    id: typeof p.id === "string" ? p.id : crypto.randomUUID(),
    name: String(p.name || "Untitled palette").slice(0, 100),
    colors,
    weights: normalizeWeights(p.weights, colors.length),
    roles,
    source:
      p.source && typeof p.source === "string"
        ? p.source.slice(0, 150)
        : "Custom palette",
    created:
      typeof p.created === "string" ? p.created : new Date().toISOString(),
  };
}
export function cssTokens(p) {
  return (
    ":root {\n" +
    p.colors.map((c, i) => "  --color-" + (i + 1) + ": " + c + ";").join("\n") +
    "\n" +
    Object.entries(p.roles)
      .map(([r, i]) => "  --" + r + ": " + p.colors[i] + ";")
      .join("\n") +
    "\n}\n"
  );
}
export function svgPalette(p) {
  let width = 1200,
    w = normalizeWeights(p.weights, p.colors.length),
    x = 0;
  let boxes = p.colors
    .map((c, i) => {
      const start = x;
      const size = (w[i] * width) / 100;
      x += size;
      return (
        '<rect x="' +
        start.toFixed(2) +
        '" y="0" width="' +
        (size + 0.1).toFixed(2) +
        '" height="370" fill="' +
        c +
        '"/><text x="' +
        (start + size / 2).toFixed(2) +
        '" y="405" text-anchor="middle" font-size="18" fill="#20231f">' +
        (size > 65 ? c : "") +
        "</text>"
      );
    })
    .join("");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="430" viewBox="0 0 1200 430"><rect width="1200" height="430" fill="#ffffff"/>' +
    boxes +
    "</svg>"
  );
}
export function extractPixels(data, count = 5) {
  let buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 180) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2],
      key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    let entry = buckets.get(key) || [0, 0, 0, 0];
    entry[0]++;
    entry[1] += r;
    entry[2] += g;
    entry[3] += b;
    buckets.set(key, entry);
  }
  let ranked = [...buckets.values()].sort((a, b) => b[0] - a[0]);
  let chosen = [];
  for (let [n, r, g, b] of ranked) {
    let rgb = [r / n, g / n, b / n];
    if (chosen.every((c) => Math.hypot(...c.map((v, i) => v - rgb[i])) >= 43))
      chosen.push(rgb);
    if (chosen.length === count) break;
  }
  return chosen.map(rgbToHex);
}
export function lab(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function distance(a, b) {
  const q = lab(b);
  return Math.hypot(...lab(a).map((x, i) => x - q[i]));
}
export function matches(book, colors, selected, locked, purpose) {
  const base = colors[selected],
    held = [...new Set([selected, ...locked])];
  return book
    .map((p) => {
      let pool = [...p.colors],
        nearest = pool
          .sort((a, b) => distance(base, a) - distance(base, b))
          .shift();
      const out = colors.map((c, i) => (held.includes(i) ? c : null));
      for (const i of locked)
        if (i !== selected && pool.length > 1)
          pool
            .sort((a, b) => distance(colors[i], a) - distance(colors[i], b))
            .shift();
      for (const c of pool) {
        let i = out.indexOf(null);
        if (i >= 0) out[i] = c;
        else if (out.length < 8) out.push(c);
      }
      while (out.at(-1) === null) out.pop();
      const result = out.map((c, i) => c || colors[i]),
        d = distance(nearest, base),
        { max } = paletteMetrics(result);
      const spread = Math.max(...result.map((c) => distance(c, base)));
      return {
        ...p,
        result,
        nearest,
        d,
        max,
        score:
          d +
          (purpose === "Interface"
            ? Math.max(0, 7 - max) * 0.023
            : purpose === "Identity"
              ? -0.21 * spread
              : purpose === "Editorial"
                ? -0.03 * result.length
                : 0),
      };
    })
    .filter((p) => p.result.join() != colors.join())
    .sort((a, b) => a.score - b.score);
}
export const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
export function ramp(hex) {
  const L = lab(hex)[0],
    target = [0.98, 0.94, 0.88, 0.8, 0.71, 0.62, 0.54, 0.45, 0.36, 0.26, 0.17];
  const anchor = target.reduce((a, b) =>
    Math.abs(b - L) < Math.abs(a - L) ? b : a,
  );
  return Object.fromEntries(
    steps.map((n, i) => {
      let t = target[i],
        lo = 0,
        hi = 1,
        c = hex;
      if (t !== anchor)
        for (let j = 0; j < 14; j++) {
          let f = (lo + hi) / 2;
          c = mix("#000000", hex, f);
          if (t > L) c = mix(hex, "#FFFFFF", f);
          if (lab(c)[0] < t) lo = f;
          else hi = f;
        }
      return [n, c];
    }),
  );
}
export function system(p, correct = false, threshold = 4.5) {
  const color = (k) => p.colors[p.roles[k]],
    primary = color("primary"),
    secondary = color("accent");
  const scales = Object.fromEntries(
    Object.entries({
      primary,
      secondary,
      neutral: "#737373",
      success: "#187951",
      warning: "#BC740E",
      error: "#B43538",
      info: "#326DBD",
    }).map(([k, v]) => [k, ramp(v)]),
  );
  const themes = {};
  for (const dark of [false, true]) {
    const bg = dark
      ? mix("#101215", primary, 0.08)
      : mix("#FFFFFF", secondary, 0.055);
    const surface = dark ? mix(bg, "#FFFFFF", 0.08) : "#FFFFFF";
    const fg = dark ? mix(color("text"), "#FFFFFF", 0.87) : color("text");
    const action = dark ? scales.primary[300] : primary;
    const tokens = {
      background: bg,
      surface,
      text: fg,
      muted: mix(fg, surface, 0.32),
      border: mix(surface, fg, 0.46),
      primary: action,
      secondary,
      hover: mix(action, dark ? "#FFFFFF" : "#000000", 0.14),
      active: mix(action, dark ? "#FFFFFF" : "#000000", 0.26),
      disabled: mix(surface, fg, 0.15),
      selected: mix(surface, action, 0.21),
    };
    for (const k of ["success", "warning", "error", "info"])
      tokens[k] = scales[k][dark ? 300 : 700];
    if (correct) {
      for (const k of ["text", "muted", "success", "warning", "error", "info"])
        tokens[k] = accessibleText(surface, tokens[k], threshold);
      if (contrast(tokens.text, bg) < threshold)
        tokens.text = accessibleText(bg, tokens.text, threshold);
      tokens.border = accessibleText(surface, tokens.border, 3);
    }
    for (const k of ["primary", "hover", "active", "disabled", "selected"])
      tokens["on-" + k] = correct
        ? accessibleText(tokens[k], fg, threshold)
        : k === "disabled"
          ? tokens.muted
          : k === "selected"
            ? tokens.text
            : bestText(tokens[k]);
    themes[dark ? "dark" : "light"] = tokens;
  }
  return { scales, themes };
}
export function checks(t) {
  return [
    ["Body", "text", "background"],
    ["Card", "text", "surface"],
    ["Hint", "muted", "surface"],
    ["Input outline", "border", "surface"],
    ...["primary", "hover", "active", "disabled", "selected"].map((k) => [
      k,
      "on-" + k,
      k,
    ]),
    ...["success", "warning", "error", "info"].map((k) => [k, k, "surface"]),
  ].map(([label, a, b]) => ({ label, a, b, r: contrast(t[a], t[b]) }));
}
export const ratio = (r) => (Math.floor(r * 100) / 100).toFixed(2);
export function sheet({ scales, themes }) {
  const block = (selector, o) =>
    selector +
    " {\n" +
    Object.entries(o)
      .map(([k, v]) => "  --" + k + ": " + v + ";")
      .join("\n") +
    "\n}\n";
  return (
    block(
      ":root",
      Object.fromEntries(
        Object.entries(scales).flatMap(([k, v]) =>
          Object.entries(v).map(([n, c]) => [k + "-" + n, c]),
        ),
      ),
    ) +
    block(':root, [data-theme="light"]', themes.light) +
    block('[data-theme="dark"]', themes.dark)
  );
}
