import React, { useState } from "react";
import {
  matches,
  lab,
  distance,
  contrast,
  ratio,
  system,
  checks,
  sheet,
  steps,
  hexToRgb,
  rgbToHsl,
  bestText,
  autoRoles,
  presetWeights,
  accessibleText,
} from "./color";
import data from "./wada.json";
import "./lab.css";
const visions = {
  Standard: null,
  Protanopia:
    ".152286 1.052583 -.204868 0 0 .114503 .786281 .099216 0 0 -.003882 -.048116 1.051998 0 0 0 0 0 1 0",
  Deuteranopia:
    ".367322 .860646 -.227968 0 0 .280085 .672501 .047413 0 0 -.01182 .04294 .968881 0 0 0 0 0 1 0",
  Tritanopia:
    "1.255528 -.076749 -.178779 0 0 -.078411 .930809 .147602 0 0 .004733 .691367 .3039 0 0 0 0 0 1 0",
  Grayscale: Array(3).fill(".2126 .7152 .0722 0 0").join(" ") + " 0 0 0 1 0",
};
function Strip({ colors }) {
  return (
    <div className="strip">
      {colors.map((c, i) => (
        <span key={i} title={c} style={{ background: c }} />
      ))}
    </div>
  );
}
function Select({ label, values, value, set }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Find({ p, selected, locked, apply }) {
  const [purpose, set] = useState("Closest"),
    [limit, more] = useState(6);
  const list = matches(data.palettes, p.colors, selected, locked, purpose);
  return (
    <>
      <div className="rail">
        <Select
          label="Rank by"
          values={["Closest", "Interface", "Identity", "Editorial"]}
          value={purpose}
          set={set}
        />
        <p>
          {
            {
              Closest: "Smallest OKLab distance to your anchor.",
              Interface: "Favors a strong text and background pair.",
              Identity: "Favors a distinct accent against your anchor.",
              Editorial: "Favors more colors for complex layouts.",
            }[purpose]
          }{" "}
          The selected color and locks stay in place. Other slots may change or
          disappear.
        </p>
      </div>
      <div className="tiles">
        {list.slice(0, limit).map((x) => (
          <article className="panel" key={x.id}>
            <h3>
              Wada {String(x.id).padStart(3, "0")} · p. {x.page}
            </h3>
            <small>Archive sample · closest {x.nearest}</small>
            <Strip colors={x.colors} />
            <small>Adaptation · best pair {ratio(x.max)}:1</small>
            <Strip colors={x.result} />
            <p>
              {x.max >= 4.5
                ? "Includes an AA body text pair."
                : "Add a darker or lighter text color."}{" "}
              {Math.max(
                ...x.result.map((c) => distance(c, p.colors[selected])),
              ) > 0.28
                ? "Strong separation from the anchor."
                : "Closer to the anchor in OKLab."}
            </p>
            <button className="button secondary" onClick={() => apply(x)}>
              Use adaptation ↗
            </button>
          </article>
        ))}
      </div>
      {!list.length && <p>Unlock a color to make room for suggestions.</p>}
      {limit < list.length && (
        <button className="button secondary" onClick={() => more(limit + 6)}>
          Show more
        </button>
      )}
    </>
  );
}
function Analysis({ p, copy }) {
  const rows = p.colors.map((c, i) => {
    const [l, a, b] = lab(c),
      [h, s] = rgbToHsl(hexToRgb(c));
    return {
      c,
      i,
      l,
      h,
      s,
      temp:
        Math.hypot(a, b) < 0.03
          ? "Neutral"
          : h < 85 || h >= 315
            ? "Warm"
            : "Cool",
    };
  });
  const pairs = rows.flatMap((x) =>
    rows
      .slice(x.i + 1)
      .map((y) => ({
        x,
        y,
        d: distance(x.c, y.c),
        r: contrast(x.c, y.c),
        angle: 180 - Math.abs(Math.abs(x.h - y.h) - 180),
      })),
  );
  const close = [...pairs].sort((a, b) => a.d - b.d)[0],
    best = [...pairs].sort((a, b) => b.r - a.r)[0];
  const span =
    Math.max(...rows.map((x) => x.l)) - Math.min(...rows.map((x) => x.l));
  return (
    <>
      <div className="tiles">
        {[
          [
            "Lightness range",
            Math.round(span * 100) + " pts",
            span < 0.4
              ? "Consider a lighter surface or deeper ink."
              : "Use the extremes to create hierarchy.",
          ],
          [
            "Closest pair",
            close.x.c + " / " + close.y.c,
            close.d < 0.08
              ? "Very close in OKLab. Use labels or patterns to separate them."
              : "Nearest neighbors are " +
                close.d.toFixed(3) +
                " OKLab units apart.",
          ],
          [
            "Strongest contrast",
            ratio(best.r) + ":1",
            best.x.c +
              " with " +
              best.y.c +
              (best.r >= 4.5
                ? " passes AA for body text."
                : " needs adjustment for body text."),
          ],
        ].map(([a, b, c]) => (
          <article key={a} className="panel">
            <small>{a}</small>
            <h3>{b}</h3>
            <p>{c}</p>
          </article>
        ))}
      </div>
      <article className="panel">
        <h3>Color hierarchy</h3>
        <p>
          Bar length shows OKLab lightness. Temperature uses an approximate hue
          split. Share comes from your Studio proportions.
        </p>
        {[...rows]
          .sort((a, b) => p.weights[b.i] - p.weights[a.i])
          .map(({ i, c, l, s, h, temp }, j) => (
            <div className="reading" key={i}>
              <button
                onClick={() => copy(c)}
                style={{ background: c, color: bestText(c) }}
              >
                {c}
              </button>
              <div>
                <b>
                  {j ? "Supporting" : "Largest share"} ·{" "}
                  {Math.round(p.weights[i])}% · {temp}
                </b>
                <p>
                  {s ? Math.round(h) + "° hue" : "Achromatic"} · {Math.round(s)}
                  % HSL saturation · {Math.round(l * 100)}% lightness
                </p>
                <div className="meter">
                  <div style={{ width: l * 100 + "%", background: c }} />
                </div>
              </div>
            </div>
          ))}
      </article>
      <article className="panel">
        <h3>Hue relationships</h3>
        {pairs.map(({ x, y, angle, d }) => (
          <p key={x.i + "-" + y.i}>
            {x.c} × {y.c} ·{" "}
            {x.s < 3 || y.s < 3
              ? "Neutral pairing"
              : Math.round(angle) +
                "° · " +
                (angle < 15
                  ? "Similar hues"
                  : angle < 50
                    ? "Analogous"
                    : angle > 155
                      ? "Near complements"
                      : angle > 105 && angle < 135
                        ? "Triadic interval"
                        : "Split hues")}{" "}
            · Δ OK {d.toFixed(3)}
          </p>
        ))}
      </article>
    </>
  );
}
const layouts = [
  "Landing page",
  "Mobile app",
  "Dashboard",
  "Store",
  "Sign in",
  "Form & navigation",
  "Business card",
  "Logo",
  "Packaging",
  "Social ad",
  "Editorial",
  "Poster",
  "Stationery",
];
function Scene({ layout, t, logo, ink, state, setState }) {
  const i = layouts.indexOf(layout);
  const mark = logo ? (
    <span
      className="mark"
      style={{ maskImage: "url(" + logo + ")", background: t[ink] }}
    />
  ) : (
    <b style={{ color: t[ink], fontSize: "1.7em" }}>✳ Forma</b>
  );
  const art = (
    <svg viewBox="0 0 300 250" className="art">
      <rect width="300" height="250" fill={t.secondary} />
      <circle cx="183" cy="95" r="79" fill={t.surface} />
      <path d="M0 250V145A92 92 0 0 1 184 145V250Z" fill={t.primary} />
      <path d="M106 250V184A70 70 0 0 1 246 184V250Z" fill={t.text} />
      <circle cx="177" cy="188" r="36" fill={t.background} />
    </svg>
  );
  const action = (
    <button
      disabled={state === "disabled"}
      style={{ background: t[state], color: t["on-" + state] }}
      onMouseEnter={() => state === "primary" && setState("hover")}
      onMouseLeave={() => state === "hover" && setState("primary")}
      onClick={() => setState(state === "selected" ? "primary" : "selected")}
    >
      {state === "selected"
        ? "✓ Selected"
        : [
            "Explore collection ↗",
            "View activity",
            "View report",
            "Add to bag",
            "Sign in",
            "Save details",
          ][i]}
    </button>
  );
  const field = (label) => (
    <label>
      {label}
      <input
        readOnly
        value={label === "Email" ? "hello@example.com" : "••••••••"}
        style={{
          border: "2px solid " + t.border,
          color: t.text,
          background: t.surface,
        }}
      />
    </label>
  );
  const card = {
    background: t.surface,
    color: t.text,
    padding: "1.4em",
    borderRadius: 12,
  };
  return (
    <div
      className={"stage mode" + i}
      style={{ background: t.background, color: t.text }}
    >
      {i < 6 ? (
        <>
          <div className="mast">
            {mark}
            <span>{i === 5 ? "Profile   /   Settings" : "Menu   ☰"}</span>
          </div>
          {i === 0 || i === 3 ? (
            <div className="spread">
              <div>
                <small>{i ? "OBJECTS  /  01" : "STUDIO   /   26"}</small>
                <h2>{i ? "Arch print" : "Everyday objects."}</h2>
                <p>
                  {i
                    ? "R 450 · Fine art paper"
                    : "A study in shape and balance."}
                </p>
                {action}
              </div>
              {art}
            </div>
          ) : i < 3 ? (
            <div style={card}>
              <small style={{ color: t.muted }}>MONTHLY REVENUE</small>
              <h2>R 48,260</h2>
              <b style={{ color: t.success }}>↗ 12.6% this month</b>
              <div className="bars">
                {[30, 45, 33, 60, 51, 68, 80, 65, 90, 100].map((h, j) => (
                  <span
                    key={j}
                    style={{
                      height: h + "%",
                      background: j === 9 ? t.secondary : t.primary,
                    }}
                  />
                ))}
              </div>
              {action}
            </div>
          ) : (
            <div style={card}>
              <h2>{i === 4 ? "Welcome back" : "Account details"}</h2>
              {field("Email")}
              {field("Password")}
              <p style={{ color: t.muted }}>Use at least 12 characters.</p>
              {action}
            </div>
          )}
        </>
      ) : i === 7 ? (
        <div className="logoLarge">{mark}</div>
      ) : i === 6 ? (
        <div className="spread">
          <div style={{ background: t.primary, color: t["on-primary"] }}>
            {mark}
          </div>
          <div style={card}>
            <b>Alex Silva</b>
            <p>Art direction</p>studio@example.com
          </div>
        </div>
      ) : i === 12 ? (
        <div className="paper" style={card}>
          {mark}
          <hr />
          <h3>Studio correspondence</h3>
          {[85, 96, 75, 94, 64].map((n) => (
            <div
              key={n}
              style={{
                width: n + "%",
                background: t.muted,
                height: 3,
                margin: "1em 0",
              }}
            />
          ))}
          <b>Forma Studio</b>
        </div>
      ) : (
        <div
          className="print"
          style={{ ...card, borderBottom: "12px solid " + t.primary }}
        >
          {mark}
          {i === 10 ? (
            <div className="spread">
              {art}
              <div>
                <h2>The art of less</h2>
                <p>
                  01 / A closer look at the quiet rhythm of everyday objects.
                  Form follows the hand, and color follows the light.
                </p>
              </div>
            </div>
          ) : (
            <>
              {art}
              <h2>
                {i === 8 ? "Cacao" : i === 9 ? "New arrivals" : "Form & Field"}
              </h2>
              <b>
                {i === 8
                  ? "72% DARK  ·  100 G"
                  : i === 9
                    ? "SHOP THE EDIT ↗"
                    : "DESIGN EXHIBITION   /   12—26 MAY"}
              </b>
            </>
          )}
        </div>
      )}
    </div>
  );
}
function Audit({ sys, threshold, copy }) {
  return (
    <>
      <p>
        Normal text AA ≥ 4.5 and AAA ≥ 7. Large text AA ≥ 3 and AAA ≥ 4.5. Input
        outlines use 3. Disabled text is advisory. Ratios truncate to two
        decimals. Checks use the underlying tokens before simulation.
      </p>
      <div className="tiles">
        {Object.entries(sys.themes).map(([name, t]) => (
          <article className="panel" key={name}>
            <h3>{name} theme</h3>
            {checks(t).map(({ label, a, b, r }) => {
              const outline = a === "border",
                goal = outline ? 3 : threshold,
                fix = accessibleText(t[b], t[a], goal),
                pass = r >= goal;
              return (
                <div className="audit" key={label}>
                  <div
                    style={{
                      color: t[a],
                      background: t[b],
                      border: outline ? "2px solid " + t[a] : "none",
                    }}
                  >
                    {outline ? "" : "Aa"}
                  </div>
                  <div>
                    <b>
                      {label} · {ratio(r)}:1
                    </b>
                    <p>
                      {t[a]} on {t[b]}
                    </p>
                    <small
                      style={{ color: pass ? "var(--good)" : "var(--bad)" }}
                    >
                      {outline
                        ? pass
                          ? "Pass"
                          : "Fail"
                        : r >= 7
                          ? "AAA"
                          : r >= 4.5
                            ? "AA · Large AAA"
                            : r >= 3
                              ? "Large AA only"
                              : "Fail"}
                    </small>
                    {!pass && (
                      <button onClick={() => copy(fix)}>
                        Copy{" "}
                        {contrast(fix, t[b]) >= goal ? "fix" : "best effort"}{" "}
                        {fix}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </article>
        ))}
      </div>
      <p>
        Check logo ink, illustration boundaries, focus indicators and non-color
        cues separately. Some backgrounds cannot reach AAA even with black or
        white.
      </p>
    </>
  );
}
export const names = {
  find: "Find combinations",
  system: "Design system",
  play: "Playground",
  analysis: "Palette analysis",
  audit: "Accessibility",
};
export default function Lab({
  tab,
  p,
  selected,
  setSelected,
  locked,
  patch,
  go,
  notify,
  copy,
  download,
}) {
  const [theme, setTheme] = useState("light"),
    [vision, setVision] = useState("Standard"),
    [layout, setLayout] = useState(layouts[0]),
    [logo, setLogo] = useState(""),
    [ink, setInk] = useState("text"),
    [state, setState] = useState("primary"),
    [correct, fix] = useState(false),
    [target, setTarget] = useState("AA");
  const threshold = target === "AA" ? 4.5 : 7;
  const sys = system(p, correct, threshold),
    t = sys.themes[theme],
    filter = { filter: visions[vision] ? "url(#vision)" : "none" };
  const upload = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!/\.svg$/i.test(f.name) || f.size > 2000000)
      return notify("Choose an SVG up to 2 MB");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setLogo(img.src);
        setLayout("Logo");
      };
      img.onerror = () => notify("Cannot read this SVG");
      img.src = "data:image/svg+xml;base64," + reader.result.split(",")[1];
    };
    reader.readAsDataURL(f);
  };
  if (!names[tab]) return null;
  return (
    <div className="lab">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id="vision" colorInterpolationFilters="linearRGB">
            <feColorMatrix
              type="matrix"
              values={
                visions[vision] || "1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"
              }
            />
          </filter>
        </defs>
      </svg>
      <div className="page-title">
        <div>
          <h1>
            {names[tab]}
            <span>.</span>
          </h1>
          <p>
            {p.name} · {p.source}
          </p>
        </div>
        <button className="button secondary" onClick={() => go("studio")}>
          Edit palette ↗
        </button>
      </div>
      <div className="anchors" style={filter}>
        {p.colors.map((c, i) => (
          <button
            key={i}
            style={{ color: bestText(c), background: c }}
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
          >
            {i === selected ? "✓ " : ""}
            {c}
            {locked.includes(i) ? " •" : ""}
          </button>
        ))}
      </div>
      {tab === "find" ? (
        <Find
          {...{ p, selected, locked }}
          apply={(x) => {
            patch({
              colors: x.result,
              roles: autoRoles(x.result),
              weights: presetWeights(x.result.length, "balanced"),
              source: "Adapted from Wada #" + x.id + " · p. " + x.page,
            });
            go("studio");
          }}
        />
      ) : tab === "analysis" ? (
        <Analysis {...{ p, copy }} />
      ) : (
        <>
          <div className="rail">
            <Select
              label="Theme"
              values={["light", "dark"]}
              value={theme}
              set={setTheme}
            />
            <Select
              label="Vision simulation"
              values={Object.keys(visions)}
              value={vision}
              set={setVision}
            />
            <Select
              label="Text target"
              values={["AA", "AAA"]}
              value={target}
              set={setTarget}
            />
            <button
              className={"button " + (correct ? "primary" : "secondary")}
              aria-pressed={correct}
              onClick={() => fix(!correct)}
            >
              {correct ? "✓ Corrections on" : "Auto-correct"}
            </button>
          </div>
          {correct && (
            <p>
              Corrections apply to preview and token downloads only. Check
              remaining failures in Accessibility.
            </p>
          )}
          {tab === "system" ? (
            <>
              <div className="rail">
                <button
                  className="button primary"
                  onClick={() => download("chroma.css", sheet(sys), "text/css")}
                >
                  Download CSS
                </button>
                <button
                  className="button secondary"
                  onClick={() =>
                    download(
                      "chroma.json",
                      JSON.stringify(sys, null, 2),
                      "application/json",
                    )
                  }
                >
                  Token JSON
                </button>
                <button
                  className="button secondary"
                  onClick={() =>
                    patch({ roles: { ...p.roles, primary: selected } })
                  }
                >
                  Set selected as primary
                </button>
              </div>
              <article className="panel">
                <h3>Color scales</h3>
                <p>
                  Primary and accent roles seed the first two scales. Select any
                  step to copy its HEX.
                </p>
                {Object.entries(sys.scales).map(([name, s]) => (
                  <div key={name}>
                    <h4>{name}</h4>
                    <div className="scale" style={filter}>
                      {steps.map((n) => (
                        <button
                          key={n}
                          title={s[n]}
                          style={{ color: bestText(s[n]), background: s[n] }}
                          onClick={() => copy(s[n])}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </article>
              <article className="panel">
                <h3>{theme} tokens</h3>
                <div className="tokens">
                  {Object.entries(t).map(([name, c]) => (
                    <button key={name} onClick={() => copy(c)}>
                      <span style={{ background: c, ...filter }} />
                      {name} · {c}
                    </button>
                  ))}
                </div>
              </article>
            </>
          ) : (
            <>
              <div className="rail">
                <Select
                  label="Mockup"
                  values={layouts}
                  value={layout}
                  set={setLayout}
                />
                <Select
                  label="Button state"
                  values={[
                    "primary",
                    "hover",
                    "active",
                    "selected",
                    "disabled",
                  ]}
                  value={state}
                  set={setState}
                />
                <Select
                  label="Logo ink"
                  values={Object.keys(t)}
                  value={ink}
                  set={setInk}
                />
                <label className="button secondary">
                  Upload SVG
                  <input type="file" accept=".svg" hidden onChange={upload} />
                </label>
                {logo && (
                  <button
                    className="button secondary"
                    onClick={() => setLogo("")}
                  >
                    Remove logo
                  </button>
                )}
              </div>
              <div style={filter}>
                <Scene {...{ layout, t, logo, ink, state, setState }} />
              </div>
              <p>
                SVGs use transparency as a single-ink stencil for this session.
                Simulations are approximate.{" "}
                {
                  checks(t).filter(
                    (x) =>
                      x.a !== "border" &&
                      x.a !== "on-disabled" &&
                      x.r < threshold,
                  ).length
                }{" "}
                active text pairs below {target} in {theme} mode.
              </p>
              {tab === "audit" ? (
                <Audit {...{ sys, threshold, copy }} />
              ) : (
                <button
                  className="button secondary"
                  onClick={() => go("audit")}
                >
                  Inspect contrast ↗
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
