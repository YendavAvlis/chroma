import React, { useState as state, useRef, useEffect } from "react";
import {
  lab,
  hexToRgb,
  rgbToHex,
  bestText,
  contrast,
  normalizeWeights,
  autoRoles,
} from "./color";
import { guide, values, sample, tokenFile } from "./tools";
import data from "./wada.json";
import "./workspace.css";
export const areas = {
  balance: "Proportions",
  discover: "Explore by brief",
  images: "Image studio",
  delivery: "Export studio",
  projects: "Projects",
};
const uid = () => crypto.randomUUID();
function Choice({ label, list, val, set }) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={val}
        onChange={(e) => set(e.target.value)}
      >
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Bar({ p, even = false }) {
  return (
    <div className="ribbon">
      {p.colors.map((c, i) => (
        <span
          title={c}
          style={{ background: c, flex: even ? 1 : p.weights[i] }}
          key={i}
        />
      ))}
    </div>
  );
}
export function Study({ p, style = "Orbit" }) {
  const { weights: w, colors: c } = p;
  let sum = 0;
  return (
    <svg
      viewBox="0 0 360 270"
      className="study"
      role="img"
      aria-label={style + " proportion study"}
    >
      {c.map((color, i) => {
        const start = sum;
        sum += w[i];
        if (style === "Orbit" && w[i] === 0) return null;
        return style === "Bands" ? (
          <rect
            key={i}
            x={start * 3.6}
            width={w[i] * 3.6}
            height="270"
            fill={color}
          />
        ) : style === "Orbit" ? (
          <ellipse
            key={i}
            cx="180"
            cy="135"
            rx={start ? 180 * Math.sqrt(Math.max(0, 1 - start / 100)) : 300}
            ry={start ? 135 * Math.sqrt(Math.max(0, 1 - start / 100)) : 300}
            fill={color}
          />
        ) : (
          <path
            key={i}
            fill={color}
            d={"M0 " + start * 2.7 + " H360 V" + sum * 2.7 + " H0Z"}
          />
        );
      })}
    </svg>
  );
}
function Balance({ p, patch, updateWeight, go }) {
  const [style, set] = state("Bands"),
    [before, hold] = state(null);
  return (
    <>
      <div className="rail">
        <Choice
          label="Composition"
          list={["Bands", "Orbit", "Rows"]}
          val={style}
          set={set}
        />
        {[
          [60, 30, 10],
          [70, 20, 10],
          [80, 15, 5],
          [60, 25, 10, 5],
        ].map(([a, b, c, d]) => (
          <button
            className="button secondary"
            key={a + "-" + b}
            onClick={() => {
              let n = p.colors.length;
              patch({
                weights:
                  n === 2
                    ? [a, 100 - a]
                    : n === 3
                      ? [a, b, 100 - a - b]
                      : [
                          a,
                          b,
                          ...(d
                            ? [c, ...Array(n - 3).fill(d / (n - 3))]
                            : Array(n - 2).fill(c / (n - 2))),
                        ],
              });
            }}
          >
            {[a, b, c, d].filter(Boolean).join(" / ")}
          </button>
        ))}
      </div>
      <div className="tiles">
        <article className="panel">
          <Study p={p} style={style} />
          <p>
            Rows and bands show exact shares. Orbit uses relative ring sizes.
          </p>
          <button
            className="button secondary"
            onClick={() => hold(before ? null : p)}
          >
            {before ? "Clear reference" : "Compare before editing"}
          </button>
        </article>
        {before && (
          <article className="panel">
            <Study p={before} style={style} />
            <p>Reference · {before.weights.map(Math.round).join(" / ")}</p>
            <button
              className="button secondary"
              onClick={() => patch({ weights: before.weights })}
            >
              Restore shares
            </button>
          </article>
        )}
        <article className="panel">
          {p.colors.map((c, i) => (
            <label className="share" key={i}>
              <b style={{ background: c, color: bestText(c) }}>{c}</b>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(p.weights[i])}
                onChange={(e) => updateWeight(i, +e.target.value)}
              />
              {Math.round(p.weights[i])}%
            </label>
          ))}
          <p>
            Extra colors share the final portion. Short palettes combine the
            remaining shares.
          </p>
          <button className="button primary" onClick={() => go("play")}>
            Preview in Playground ↗
          </button>
        </article>
      </div>
    </>
  );
}
const profiles = {
  Mood: {
    Calm: [0.72, 0.06, 0.42],
    Bold: [0.52, 0.18, 0.65],
    Playful: [0.68, 0.16, 0.42],
    Sophisticated: [0.44, 0.065, 0.62],
    Friendly: [0.7, 0.12, 0.32],
  },
  Industry: {
    Finance: [0.43, 0.07, 0.66, 235],
    Technology: [0.55, 0.14, 0.62, 260],
    Fashion: [0.5, 0.09, 0.65, 345],
    Healthcare: [0.78, 0.07, 0.48, 185],
    Education: [0.65, 0.14, 0.52, 75],
    Hospitality: [0.6, 0.11, 0.44, 45],
  },
  Style: {
    Minimalist: [0.65, 0.035, 0.62],
    Vintage: [0.56, 0.09, 0.35, 60],
    Bauhaus: [0.58, 0.17, 0.65],
    Swiss: [0.52, 0.09, 0.82, 25],
    Pastel: [0.81, 0.075, 0.24],
    Earthy: [0.52, 0.09, 0.38, 80],
  },
};
const archive = data.palettes.map((p) => {
  const z = p.colors.map(lab),
    n = z.length,
    l = z.map((x) => x[0]);
  return {
    ...p,
    traits: [
      l.reduce((a, b) => a + b) / n,
      z.reduce((v, [, a, b]) => v + Math.hypot(a, b), 0) / n,
      Math.max(...l) - Math.min(...l),
    ],
    angles: z.map(([, a, b]) => Math.atan2(b, a)),
  };
});
function Discover({ loadBook, favorite, favorites }) {
  const [filters, set] = state({ Mood: "Calm" }),
    [limit, more] = state(9);
  const ranked = archive
    .map((p) => ({
      ...p,
      score: Object.entries(profiles).reduce((s, [k, q]) => {
        const t = q[filters[k]];
        if (!t) return s;
        return (
          s +
          p.traits.reduce(
            (v, x, i) => v + Math.abs(x - t[i]) * [1, 3, 0.65][i],
            0,
          ) +
          (t[3]
            ? Math.min(
                ...p.angles.map(
                  (h) => 1 - Math.cos(h - (t[3] * Math.PI) / 180),
                ),
              ) * 0.35
            : 0)
        );
      }, 0),
    }))
    .sort((a, b) => a.score - b.score);
  return (
    <>
      <div className="rail">
        {Object.entries(profiles).map(([k, v]) => (
          <Choice
            key={k}
            label={k}
            list={["Any", ...Object.keys(v)]}
            val={filters[k] || "Any"}
            set={(x) => {
              set({ ...filters, [k]: x });
              more(9);
            }}
          />
        ))}
      </div>
      <p>
        All 348 archive palettes ranked by lightness, chroma, tonal range and
        selected hue preferences. These are studio suggestions, independent of
        Wada’s labels.
      </p>
      <div className="tiles">
        {ranked.slice(0, limit).map((p) => (
          <article key={p.id} className="panel">
            <Bar p={p} even />
            <p>
              Wada #{p.id} · p. {p.page} · {Math.round(p.traits[2] * 100)} point
              range
            </p>
            <div className="rail">
              <button className="button primary" onClick={() => loadBook(p)}>
                Use palette
              </button>
              <button
                className="button secondary"
                onClick={() => favorite(p.id)}
              >
                {favorites.includes(p.id) ? "♥ Saved" : "♡ Favorite"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {limit < 348 && (
        <button className="button secondary" onClick={() => more(limit + 9)}>
          More combinations
        </button>
      )}
    </>
  );
}
function Images({ replaceColors, go, notify, copy }) {
  const [board, setBoard] = state([]),
    [index, select] = state(0),
    [crop, setCrop] = state([0, 0, 100, 100]),
    [mode, setMode] = state("Dominant"),
    [count, setCount] = state(5),
    [colors, setColors] = state([]),
    [picked, pick] = state([]),
    [all, toggle] = state(false);
  const ref = useRef(),
    img = board[index];
  async function add(e) {
    let files = [...e.target.files];
    e.target.value = "";
    const batch = [];
    for (const file of files.slice(0, 8 - board.length)) {
      try {
        const bmp = await createImageBitmap(file),
          c = document.createElement("canvas"),
          f = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
        c.width = Math.max(1, Math.round(bmp.width * f));
        c.height = Math.max(1, Math.round(bmp.height * f));
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close();
        batch.push({ c, name: file.name, url: c.toDataURL() });
      } catch {
        notify("Use a readable PNG, JPEG or WebP image.");
      }
    }
    if (batch.length) {
      select(board.length);
      setBoard([...board, ...batch]);
      setCrop([0, 0, 100, 100]);
    }
  }
  useEffect(() => {
    if (!img) return;
    let pixels = [];
    for (const obj of all ? board : [img]) {
      const source = obj.c,
        [x, y, r, b] = obj === img ? crop : [0, 0, 100, 100],
        w = source.width / 100,
        h = source.height / 100,
        c = obj === img ? ref.current : document.createElement("canvas");
      c.width = Math.max(1, Math.round((r - x) * w));
      c.height = Math.max(1, Math.round((b - y) * h));
      c.getContext("2d").drawImage(
        source,
        x * w,
        y * h,
        c.width,
        c.height,
        0,
        0,
        c.width,
        c.height,
      );
      const tiny = document.createElement("canvas");
      tiny.width = tiny.height = 128;
      let ctx = tiny.getContext("2d");
      ctx.drawImage(c, 0, 0, 128, 128);
      pixels = pixels.concat(Array.from(ctx.getImageData(0, 0, 128, 128).data));
    }
    setColors(sample(pixels, count, mode));
  }, [board, img, crop, mode, count, all]);
  const out = [...new Set([...picked, ...colors])].slice(0, count);
  function usePalette(dest, aa) {
    let cs = [...out];
    if (!cs.length) return;
    if (aa || cs.length === 1) {
      let ink = bestText(cs[0]);
      cs = [cs[0], ink, ...cs.slice(1).filter((x) => x !== ink)].slice(
        0,
        count,
      );
    }
    replaceColors(cs, "Image studio", img.name.split(".")[0]);
    go(dest);
  }
  return (
    <>
      <div className="rail">
        <label className="button primary">
          Add references
          <input
            hidden
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            disabled={board.length >= 8}
            onChange={add}
          />
        </label>
        <p>Up to eight images. This local board lasts until you reload.</p>
      </div>
      {img && (
        <>
          <div className="rail">
            {board.map(({ url, name }, i) => (
              <button
                aria-pressed={index === i}
                className="thumb"
                key={i}
                onClick={() => {
                  select(i);
                  setCrop([0, 0, 100, 100]);
                }}
              >
                <img alt={name} src={url} />
              </button>
            ))}
            <button
              className="button secondary"
              onClick={() => {
                setBoard(board.filter((_, i) => index !== i));
                select(0);
                setCrop([0, 0, 100, 100]);
                pick([]);
              }}
            >
              Remove image
            </button>
          </div>
          <div className="tiles">
            <article className="panel">
              <canvas
                ref={ref}
                onClick={(e) => {
                  let el = ref.current,
                    r = el.getBoundingClientRect(),
                    px = el
                      .getContext("2d")
                      .getImageData(
                        ((e.clientX - r.left) * el.width) / r.width,
                        ((e.clientY - r.top) * el.height) / r.height,
                        1,
                        1,
                      ).data;
                  if (px[3] < 150) return notify("Transparent area");
                  let c = rgbToHex([...px].slice(0, 3));
                  pick([c, ...picked.filter((v) => v !== c)].slice(0, 8));
                  notify("Pinned " + c);
                }}
              />
              <p>Tap the crop to pin a pixel. Pinned colors come first.</p>
              {["Left", "Top", "Right", "Bottom"].map((k, i) => (
                <label key={k} className="share">
                  {k}
                  <input
                    type="range"
                    min={i < 2 ? 0 : crop[i - 2] + 1}
                    max={i < 2 ? crop[i + 2] - 1 : 100}
                    value={crop[i]}
                    onChange={(e) =>
                      setCrop(
                        crop.map((v, j) => (j === i ? +e.target.value : v)),
                      )
                    }
                  />
                  {crop[i]}%
                </label>
              ))}
              <button
                className="button secondary"
                onClick={() => setCrop([0, 0, 100, 100])}
              >
                Reset crop
              </button>
            </article>
            <article className="panel">
              <div className="rail">
                <Choice
                  label="Extraction"
                  val={mode}
                  set={setMode}
                  list={["Dominant", "Vibrant", "Muted", "Light", "Dark"]}
                />
                <Choice
                  label="Colors"
                  val={count}
                  set={(v) => setCount(+v)}
                  list={[2, 3, 4, 5, 6, 7, 8]}
                />
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={all}
                  onChange={(e) => toggle(e.target.checked)}
                />{" "}
                Sample entire board
              </label>
              <Bar p={{ colors: out }} even />
              <p>{out.join(" · ") || "No opaque colors"} </p>
              <p>
                Similar samples are merged. A single color gets contrasting ink.
              </p>
              <div className="rail">
                {!!picked.length && (
                  <button className="button secondary" onClick={() => pick([])}>
                    Clear pins
                  </button>
                )}
                {!!out.length && (
                  <>
                    <button
                      className="button primary"
                      onClick={() => usePalette("studio")}
                    >
                      Use colors
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => usePalette("find")}
                    >
                      Match Wada
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => usePalette("audit", true)}
                    >
                      Add contrasting ink
                    </button>
                  </>
                )}
              </div>
            </article>
          </div>
        </>
      )}
    </>
  );
}
async function pdf(items, download, title, notes = "", client = "") {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = 0;
  function header() {
    y = 48;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#365E49");
    doc.text(
      "CHROMA    /    COLOR GUIDELINES                                      " +
        doc.getNumberOfPages(),
      40,
      y,
    );
    y += 28;
  }
  function line(text, size = 11, bold = false) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor("#24332A");
    for (const row of doc.splitTextToSize(text, 510)) {
      if (y > 790) {
        doc.addPage();
        header();
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(size);
        doc.setTextColor("#24332A");
      }
      doc.text(row, 40, y);
      y += size * 1.4;
    }
    y += 8;
  }
  header();
  line(title, 25, true);
  if (client) line(client, 15);
  if (notes) line(notes);
  for (const [j, p] of items.entries()) {
    if (j || y > 300) {
      doc.addPage();
      header();
    }
    line(p.name, 18, true);
    line(p.source);
    let x = 40;
    for (const [i, c] of p.colors.entries()) {
      let w = (p.weights[i] * 510) / 100;
      doc.setFillColor(c);
      doc.rect(x, y, w, 88, "F");
      x += w;
    }
    y += 112;
    line(guide(p));
    for (const [i, c] of p.colors.entries()) {
      doc.setFillColor(c);
      doc.rect(40, y - 10, 16, 14, "F");
      doc.setFontSize(10);
      const v = values(c);
      doc.text(
        c +
          "      " +
          Math.round(p.weights[i]) +
          "%      RGB " +
          v.RGB +
          "       CMYK est. " +
          v["CMYK est."],
        66,
        y,
      );
      y += 23;
    }
    line(
      "Use the listed proportions as a starting point. Proof estimated CMYK values with your printer before production.",
      10,
    );
    if (p.note) line(p.note);
  }
  download(
    "chroma-guidelines.pdf",
    doc.output("arraybuffer"),
    "application/pdf",
  );
}
function Delivery({ p, download, copy, exportFile, notify }) {
  function send(k) {
    if (["SVG", "PNG", "CSS", "JSON"].includes(k)) return exportFile(k);
    if (k === "PDF")
      return pdf([p], download, "Palette guide").catch(() =>
        notify("PDF creation failed"),
      );
    download(
      "chroma-" +
        k.toLowerCase() +
        "." +
        ({ Tailwind: "css", Figma: "tokens.json" }[k] || k.toLowerCase()),
      tokenFile(p, k),
      "application/octet-stream",
    );
  }
  return (
    <>
      <Bar p={p} />
      <div className="tiles">
        {[
          ["Design & print", "ASE", "ACO", "GPL", "PDF"],
          ["Development", "Figma", "Tailwind", "SCSS", "CSS"],
          ["Palette", "SVG", "PNG", "JSON"],
        ].map(([title, ...kinds]) => (
          <article key={title} className="panel">
            <h3>{title}</h3>
            <div className="rail">
              {kinds.map((k) => (
                <button
                  className="button secondary"
                  key={k}
                  onClick={() => send(k)}
                >
                  {k}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      <p>
        Figma uses DTCG color tokens. Tailwind uses v4 @theme. Adobe swatches
        use RGB. CMYK estimates are unprofiled. Select any value to copy it.
      </p>
      <div className="tiles">
        {p.colors.map((c, i) => (
          <article className="panel" key={i}>
            <Bar even p={{ colors: [c] }} />
            {Object.entries(values(c)).map(([k, v]) => (
              <button className="conversion" key={k} onClick={() => copy(v)}>
                <b>{k}</b>
                {v}
              </button>
            ))}
          </article>
        ))}
      </div>
    </>
  );
}
function Projects({
  projects,
  setProjects,
  p,
  saved,
  go,
  patch,
  setSelected,
  setLocked,
  download,
  backup,
  notify,
}) {
  const [client, clientName] = state(""),
    [name, rename] = state(""),
    [active, open] = state(""),
    [source, choose] = state(""),
    [pair, compare] = state([]);
  const current = projects.find((x) => x.id === active) || projects[0];
  function update(changes) {
    setProjects(
      projects.map((x) => (x.id === current.id ? { ...x, ...changes } : x)),
    );
  }
  function change(id, values) {
    update({
      items: current.items.map((x) => (x.id === id ? { ...x, ...values } : x)),
    });
  }
  function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    let id = uid();
    setProjects([
      {
        name: name.trim(),
        client: client.trim() || "Personal",
        id,
        notes: "",
        items: [],
      },
      ...projects,
    ]);
    open(id);
    rename("");
    compare([]);
  }
  function restore(x) {
    patch({ ...x, id: uid() });
    setSelected(0);
    setLocked([]);
    go("studio");
  }
  function add(x) {
    update({
      items: [
        {
          ...x,
          id: uid(),
          note: x.note || "",
          pinned: false,
          created: new Date().toISOString(),
        },
        ...current.items,
      ],
    });
    notify("Project snapshot added");
  }
  return (
    <>
      <form className="rail" onSubmit={create}>
        <input
          placeholder="Client"
          aria-label="Client"
          value={client}
          maxLength={80}
          onChange={(e) => clientName(e.target.value)}
        />
        <input
          placeholder="Project name"
          aria-label="Project name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <button className="button primary">Create project</button>
        <button type="button" className="button secondary" onClick={backup}>
          Back up all
        </button>
      </form>
      {current ? (
        <>
          <div className="rail">
            {[...new Set(projects.map((x) => x.client))].map((c) => (
              <div key={c}>
                <h4>{c}</h4>
                {projects
                  .filter((x) => x.client === c)
                  .map((x) => (
                    <button
                      key={x.id}
                      className={
                        "button " +
                        (x.id === current.id ? "primary" : "secondary")
                      }
                      onClick={() => {
                        open(x.id);
                        compare([]);
                      }}
                    >
                      {x.name} · {x.items.length}
                    </button>
                  ))}
              </div>
            ))}
          </div>
          <article className="panel">
            <h3>
              {current.client} / {current.name}
            </h3>
            <textarea
              aria-label="Project guidelines"
              placeholder="Brand guidelines, audience and design rationale…"
              maxLength={3000}
              value={current.notes}
              onChange={(e) => update({ notes: e.target.value })}
            />
            <div className="rail">
              <select
                aria-label="Snapshot source"
                value={source}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Current draft · {p.name}</option>
                {saved.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <button
                className="button primary"
                onClick={() => add(saved.find((x) => x.id === source) || p)}
              >
                Add snapshot
              </button>
              <button
                className="button secondary"
                disabled={!current.items.length}
                onClick={() =>
                  pdf(
                    current.items,
                    download,
                    current.name,
                    current.notes,
                    current.client,
                  ).catch(() => notify("PDF creation failed"))
                }
              >
                PDF guidelines
              </button>
            </div>
            <p>
              Snapshots keep earlier versions intact. Open a copy to edit it.
              Select two versions to compare.
            </p>
          </article>
          {pair.length === 2 && (
            <div className="tiles">
              {pair
                .map((id) => current.items.find((x) => x.id === id))
                .filter(Boolean)
                .map((x) => (
                  <article className="panel" key={x.id}>
                    <h3>{x.name}</h3>
                    <Bar p={x} />
                    <p>{guide(x)}</p>
                    <p>{x.note}</p>
                  </article>
                ))}
            </div>
          )}
          <div className="tiles">
            {[...current.items]
              .sort((a, b) => Number(b.pinned) - Number(a.pinned))
              .map((x) => (
                <article className="panel" key={x.id}>
                  <small>{new Date(x.created).toLocaleString()}</small>
                  <h3>{x.name}</h3>
                  <Bar p={x} />
                  <textarea
                    aria-label="Design note"
                    placeholder="Why this combination?"
                    maxLength={1000}
                    value={x.note}
                    onChange={(e) => change(x.id, { note: e.target.value })}
                  />
                  <div className="rail">
                    <button
                      className="button primary"
                      onClick={() => restore(x)}
                    >
                      Open copy
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => change(x.id, { pinned: !x.pinned })}
                    >
                      {x.pinned ? "★ Pinned" : "☆ Pin"}
                    </button>
                    <button
                      className="button secondary"
                      onClick={() =>
                        compare(
                          pair.includes(x.id)
                            ? pair.filter((id) => id !== x.id)
                            : [...pair.slice(-1), x.id],
                        )
                      }
                    >
                      {pair.includes(x.id) ? "✓ Compare" : "Compare"}
                    </button>
                    <button
                      className="plain"
                      onClick={() => {
                        if (confirm("Remove this project snapshot?")) {
                          update({
                            items: current.items.filter((y) => y.id !== x.id),
                          });
                          compare([]);
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </>
      ) : (
        <p>
          Create your first project to collect palettes and compare revisions.
          Restore a backup through Import palette.
        </p>
      )}
    </>
  );
}
export default function Workspace(props) {
  const { tab, p, go } = props;
  const Page = {
    balance: Balance,
    discover: Discover,
    delivery: Delivery,
    projects: Projects,
  }[tab];
  return (
    <div hidden={!areas[tab]}>
      <section className="lab work">
        <div className="page-title">
          <div>
            <h1>
              {areas[tab]}
              <span>.</span>
            </h1>
            <p>
              {p.name} · {p.colors.length} colors
            </p>
          </div>
          <button className="button secondary" onClick={() => go("studio")}>
            Back to Studio
          </button>
        </div>
        <div hidden={tab !== "images"}>
          <div className="lab work">
            <Images {...props} />
          </div>
        </div>
        {Page && <Page {...props} />}
      </section>
    </div>
  );
}
export function Practice({ p, days, setDays, go }) {
  const now = new Date(),
    num = Math.floor(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
    );
  const target = data.palettes[num % data.palettes.length],
    ink = p.colors[p.roles.text],
    paper = p.colors[p.roles.background];
  const activities = [
    [
      "Rebuild Wada #" + target.id + " in Studio. Match the swatches in order.",
      target.colors.join() === p.colors.join(),
      "studio",
    ],
    [
      "Design a reading theme with at least 7:1 contrast between text and background.",
      contrast(ink, paper) >= 7,
      "studio",
    ],
    [
      "Give the dominant color 70% and use no more than 10% for the smallest accent.",
      Math.round(Math.max(...p.weights)) === 70 &&
        Math.min(...p.weights) > 0 &&
        Math.min(...p.weights) <= 10.01,
      "balance",
    ],
    [
      "Build a high-contrast call to action. Primary and background need 4.5:1 contrast or higher.",
      contrast(p.colors[p.roles.primary], paper) >= 4.5,
      "studio",
    ],
    [
      "Make a three-color identity with text contrast of 4.5:1 or more.",
      p.colors.length === 3 && contrast(ink, paper) >= 4.5,
      "studio",
    ],
  ];
  const [task, pass, tab] = activities[num % activities.length];
  return (
    <article className="panel" style={{ padding: 20, marginBottom: 16 }}>
      <div className="eyebrow">DAILY STUDY · {days.length} COMPLETE</div>
      <h3>{task}</h3>
      {num % 5 === 0 && (
        <div className="work">
          <Bar p={target} even />
          <p>{target.colors.join(" · ")}</p>
        </div>
      )}
      <div className="rail">
        <button className="button secondary" onClick={() => go(tab)}>
          Practice
        </button>
        <button
          className="button primary"
          disabled={!pass || days.includes(num)}
          onClick={() => setDays([...days, num])}
        >
          {days.includes(num)
            ? "Completed today"
            : pass
              ? "Record success"
              : "Criteria pending"}
        </button>
      </div>
    </article>
  );
}
