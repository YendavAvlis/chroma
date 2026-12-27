import Workspace, { areas, Study, Practice } from "./Workspace";
import { validateProjects } from "./tools";
import { FolderKanban, Compass, Proportions, FileOutput } from "lucide-react";
import Lab, { names } from "./Lab";
import { ratio } from "./color";
import {
  ScanEye,
  Layers,
  PanelsTopLeft,
  ChartColumn,
  Accessibility,
} from "lucide-react";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Palette,
  BookOpen,
  LibraryBig,
  Bookmark,
  GraduationCap,
  Sun,
  Moon,
  Menu,
  X,
  Plus,
  Shuffle,
  Lock,
  Unlock,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Download,
  Upload,
  ImagePlus,
  SlidersHorizontal,
  SwatchBook,
  Contrast,
  LayoutDashboard,
  Frame,
  Shapes,
  Trash2,
  Search,
  Heart,
  RotateCcw,
  Info,
  PanelTop,
  Smartphone,
  Monitor,
  MoveLeft,
  MoveRight,
  CloudOff,
  Wifi,
  ChevronDown,
  Lightbulb,
  RefreshCw,
  CheckCircle2,
  Save,
  FolderOpen,
  Paintbrush,
  ArrowRight,
} from "lucide-react";
import data from "./wada.json";
import {
  normalizeHex,
  hexToRgb,
  rgbToHsl,
  hslToHex,
  contrast,
  bestText,
  accessibleText,
  harmonize,
  paletteMetrics,
  presetWeights,
  normalizeWeights,
  autoRoles,
  nearestIndex,
  mix,
  validatePalette,
  cssTokens,
  svgPalette,
  extractPixels,
} from "./color.js";
import "./styles.css";
const KEY = "chroma.v1";
const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  Date.now().toString(36) + Math.random().toString(36).slice(2);
const formatId = (n) => String(n).padStart(3, "0");
const initial = () => {
  const p = data.palettes.find((p) => p.id === 241);
  return {
    id: uid(),
    name: "Earth & ink",
    colors: p.colors,
    weights: presetWeights(p.colors.length, "balanced"),
    roles: autoRoles(p.colors),
    source: "Wada #241 · p. 150",
    created: new Date().toISOString(),
  };
};
const readLocal = (key, fallback) => {
  try {
    let r = localStorage.getItem(KEY + "." + key);
    return r ? JSON.parse(r) : fallback;
  } catch {
    return fallback;
  }
};
function usePersistent(key, initialValue) {
  const [v, setV] = useState(() =>
    readLocal(
      key,
      typeof initialValue === "function" ? initialValue() : initialValue,
    ),
  );
  useEffect(() => {
    try {
      localStorage.setItem(KEY + "." + key, JSON.stringify(v));
    } catch {
      window.dispatchEvent(new Event("storagefail"));
    }
  }, [v, key]);
  return [v, setV];
}
const download = (filename, content, type) => {
  const url = URL.createObjectURL(
    content instanceof Blob ? content : new Blob([content], { type }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
const safeName = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "chroma-palette";
const nav = [
  ["studio", "Studio", Palette],
  ["find", names.find, ScanEye],
  ["system", names.system, Layers],
  ["play", names.play, PanelsTopLeft],
  ["analysis", names.analysis, ChartColumn],
  ["audit", names.audit, Accessibility],
  ["balance", areas.balance, Proportions],
  ["discover", areas.discover, Compass],
  ["delivery", areas.delivery, FileOutput],
  ["projects", areas.projects, FolderKanban],
  ["archive", "Wada archive", BookOpen],
  ["index", "Color index", SwatchBook],
  ["saved", "My collection", Bookmark],
  ["learn", "Learn", GraduationCap],
];
const roles = ["background", "text", "primary", "accent"];
const profileNames = {
  "wide-lightness-span": "Strong lightness",
  "narrow-lightness-span": "Similar lightness",
  "wide-hue-separation": "Wide hue contrast",
  "close-hue-family": "Related hues",
  "muted-vivid-mixture": "Muted + vivid",
  "has-normal-text-contrast-pair": "Text contrast",
};
const lessons = [
  {
    id: "harmony",
    title: "Harmony is a relationship",
    sub: "Hue, lightness & chroma",
    page: "16–21",
    text: "Wada distinguishes similar and contrasting tonal combinations. Similar hues may unify a composition; contrasting hues can create tension and emphasis. Lightness and chroma matter as much as hue.",
    exercise:
      "Compare a related-hue palette with a contrasting one. Hold the lightness as similar as possible. Which feels calmer, and why?",
    palette: 1,
  },
  {
    id: "lightness",
    title: "Contrast is not just color",
    sub: "Grayscale & legibility",
    page: "20–21",
    text: "Two strongly different hues can have almost identical luminance. Check a composition in grayscale before relying on its color differences for text or hierarchy.",
    exercise:
      "Load combination 001. Open the contrast matrix. Compare it with combination 002 and note the change in text contrast.",
    palette: 1,
  },
  {
    id: "proportions",
    title: "Change the quantity",
    sub: "Wada’s paper-mask principle",
    page: "23–24",
    text: "Equal-sized swatches are a reference, not a composition. Wada invites readers to vary exposed areas with paper shapes. A small intense accent can be more effective than a large one.",
    exercise:
      "Load combination 241. Compare 60/25/10/5 with equal areas and a minimal accent. Change which color dominates.",
    palette: 241,
  },
  {
    id: "context",
    title: "Material and surroundings",
    sub: "Perception in context",
    page: "21–23",
    text: "The same nominal color can appear different on silk, cotton, paper, or a screen. Neighboring colors and transparency also influence perceived color.",
    exercise:
      "Use the graphic design preview, then switch to the UI preview and compare what changes when the same palette has a different visual role.",
    palette: 310,
  },
  {
    id: "system",
    title: "Turn a palette into a system",
    sub: "Practical design tokens",
    page: "Modern application",
    text: "A color system translates a palette into background, text, action, accent, and supporting tokens. Add light/dark variants and check contrast for the actual uses.",
    exercise:
      "Choose a palette with an AA pair. Assign roles, correct text contrast if needed, and export CSS tokens.",
    palette: 289,
  },
  {
    id: "original",
    title: "Create your own harmony",
    sub: "Practice without a reference",
    page: "16–19",
    text: "Use Wada’s principles as a foundation, not a constraint. Experiment with color relationships and evaluate the design in context.",
    exercise:
      "Start with your favorite color, generate a new harmony, adjust two swatches manually, save it, and export a graphic swatch sheet.",
    palette: 180,
  },
];
function App() {
  const [failed, fail] = useState(false);
  React.useLayoutEffect(() => {
    const warn = () => fail(true);
    window.addEventListener("storagefail", warn);
    return () => window.removeEventListener("storagefail", warn);
  }, []);
  const [tab, setTab] = useState("studio");
  const [rawDraft, setDraft] = usePersistent("draft", initial);
  const draft = useMemo(
    () => validatePalette(rawDraft) || initial(),
    [rawDraft],
  );
  const [versions, setVersions] = usePersistent("versions", []);
  const [days, setDays] = usePersistent("practice", []);
  const [projects, setProjects] = usePersistent("projects", []);
  const [saved, setSaved] = usePersistent("saved", []);
  const [favorites, setFavorites] = usePersistent("favorites", []);
  const [completed, setCompleted] = usePersistent("lessons", []);
  const [notes, setNotes] = usePersistent("notes", {});
  const [theme, setTheme] = usePersistent("theme", "light");
  const [selected, setSelected] = useState(0);
  const [locked, setLocked] = useState([]);
  const [mode, setMode] = useState("analogous");
  const [preview, setPreview] = useState("ui");
  const [designMode, setDesignMode] = useState("light");
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [archiveQuery, setArchiveQuery] = useState("");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [profile, setProfile] = useState("all");
  const [sort, setSort] = useState("id");
  const [onlyFav, setOnlyFav] = useState(false);
  const [page, setPage] = useState(1);
  const [indexQuery, setIndexQuery] = useState("");
  const [indexFamily, setIndexFamily] = useState("all");
  const [modal, setModal] = useState(null);
  const [hexField, setHexField] = useState(draft.colors[0]);
  const [lessonOpen, setLessonOpen] = useState("harmony");
  const fileRef = useRef(null);
  const toastTimer = useRef(null);
  const notify = (t) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      theme === "dark" ? "#151b18" : "#f7f6ef";
  }, [theme]);
  useEffect(() => {
    let on = () => setOnline(true),
      off = () => setOnline(false),
      before = (e) => {
        e.preventDefault();
        setInstallPrompt(e);
      },
      done = () => {
        setInstallPrompt(null);
        notify("Chroma installed");
      };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  useEffect(() => {
    setHexField(draft.colors[Math.min(selected, draft.colors.length - 1)]);
  }, [draft.colors.join(), selected]);
  useEffect(
    () => setPage(1),
    [archiveQuery, sizeFilter, profile, sort, onlyFav],
  );
  useEffect(() => {
    const dismiss = (e) => {
      if (e.key === "Escape") {
        setModal(null);
        setMenu(false);
        setExportOpen(false);
      }
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, []);
  const go = (t) => {
    setTab(t);
    setMenu(false);
    setExportOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const patch = (changes, remember = true) => {
    if (
      changes.colors &&
      !changes.source &&
      draft.source.startsWith("Wada") &&
      !draft.source.endsWith("(adapted)")
    )
      changes.source = draft.source + " (adapted)";
    if (remember) setHistory((h) => [...h.slice(-29), draft]);
    setDraft({ ...draft, ...changes });
  };
  const changeColor = (i, hex) => {
    const norm = normalizeHex(hex);
    if (!norm || norm === draft.colors[i]) return;
    let colors = [...draft.colors];
    colors[i] = norm;
    patch({
      colors,
      source:
        draft.source.startsWith("Wada") && !draft.source.endsWith("(adapted)")
          ? draft.source + " (adapted)"
          : draft.source,
    });
  };
  const replaceColors = (
    colors,
    source = "Custom palette",
    name = draft.name,
  ) => {
    setHistory((h) => [...h.slice(-29), draft]);
    setDraft({
      ...draft,
      id: uid(),
      name,
      colors,
      weights: presetWeights(colors.length, "balanced"),
      roles: autoRoles(colors),
      source,
    });
    setLocked([]);
    setSelected(0);
  };
  const loadBook = (p) => {
    replaceColors(
      p.colors,
      "Wada #" + formatId(p.id) + " · p. " + p.page,
      "Wada " + formatId(p.id),
    );
    go("studio");
    notify("Combination " + formatId(p.id) + " loaded");
  };
  const copy = async (value, message = "Copied to clipboard") => {
    try {
      if (navigator.clipboard && window.isSecureContext)
        await navigator.clipboard.writeText(value);
      else {
        let t = document.createElement("textarea");
        t.value = value;
        document.body.append(t);
        t.select();
        if (!document.execCommand("copy")) throw new Error("copy");
        t.remove();
      }
      notify(message);
    } catch {
      setModal({ type: "copy", text: value });
    }
  };
  const random = () => {
    let colors = draft.colors.map((c, i) =>
      locked.includes(i)
        ? c
        : data.index[Math.floor(Math.random() * data.index.length)].hex,
    );
    patch({ colors, source: "Custom · sampled color index" });
    notify("New combination generated");
  };
  const generate = () => {
    let colors = harmonize(draft.colors[selected], mode, draft.colors.length);
    if (selected !== 0) {
      const temp = colors[0];
      colors[0] = colors[selected];
      colors[selected] = temp;
    }
    colors = colors.map((c, i) => (locked.includes(i) ? draft.colors[i] : c));
    patch({ colors, source: "Custom · " + mode + " harmony" });
    notify("Harmony generated");
  };
  const addColor = () => {
    if (draft.colors.length === 8) return notify("Maximum 8 colors");
    let colors = [
      ...draft.colors,
      data.index[Math.floor(Math.random() * data.index.length)].hex,
    ];
    patch({ colors, weights: presetWeights(colors.length, "balanced") });
    setSelected(colors.length - 1);
  };
  const addIndex = (hex) => {
    if (draft.colors.length === 8)
      return notify("Maximum 8 colors; remove one first");
    let colors = [...draft.colors, hex];
    patch({ colors, weights: presetWeights(colors.length, "balanced") });
    setSelected(colors.length - 1);
    go("studio");
    notify("Color added to your palette");
  };
  const removeColor = (i) => {
    if (draft.colors.length <= 2) return notify("Keep at least two colors");
    const colors = draft.colors.filter((_, j) => j !== i);
    let nextRoles = {};
    for (let r of roles) {
      const old = draft.roles[r];
      nextRoles[r] = old === i ? autoRoles(colors)[r] : old > i ? old - 1 : old;
    }
    patch({
      colors,
      weights: normalizeWeights(
        draft.weights.filter((_, j) => j !== i),
        colors.length,
      ),
      roles: nextRoles,
    });
    setLocked(locked.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
    setSelected(Math.min(i, colors.length - 1));
  };
  const moveColor = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= draft.colors.length) return;
    let colors = [...draft.colors],
      weights = [...draft.weights];
    [colors[i], colors[j]] = [colors[j], colors[i]];
    [weights[i], weights[j]] = [weights[j], weights[i]];
    let nextRoles = {};
    for (let r of roles)
      nextRoles[r] =
        draft.roles[r] === i ? j : draft.roles[r] === j ? i : draft.roles[r];
    setLocked(locked.map((x) => (x === i ? j : x === j ? i : x)));
    patch({ colors, weights, roles: nextRoles });
    setSelected(j);
  };
  const undo = () => {
    if (!history.length) return;
    setDraft(history.at(-1));
    setHistory((h) => h.slice(0, -1));
    setSelected(0);
    setLocked([]);
    notify("Change undone");
  };
  const savePalette = (duplicate = false) => {
    let p = {
      ...draft,
      ...(duplicate ? { id: uid(), name: draft.name + " copy" } : {}),
      created: new Date().toISOString(),
    };
    const next = [p, ...saved.filter((x) => x.id !== p.id)];
    try {
      localStorage.setItem(KEY + ".saved", JSON.stringify(next));
    } catch {
      fail(true);
      return notify("Save failed. Export your palette.");
    }
    const prev = saved.find((x) => x.id === p.id);
    if (prev) setVersions((v) => [prev, ...v].slice(0, 30));
    setSaved(next);
    setDraft(p);
    notify("Saved to My collection");
  };
  const favorite = (id) =>
    setFavorites((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  const exportFile = (kind) => {
    setExportOpen(false);
    let name = safeName(draft.name);
    if (kind === "CSS") download(name + ".css", cssTokens(draft), "text/css");
    if (kind === "JSON")
      download(
        name + ".json",
        JSON.stringify(draft, null, 2),
        "application/json",
      );
    if (kind === "SVG")
      download(name + ".svg", svgPalette(draft), "image/svg+xml");
    if (kind === "PNG") {
      const canvas = document.createElement("canvas");
      canvas.width = 1400;
      canvas.height = 540;
      let ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 1400, 540);
      let x = 0;
      draft.colors.forEach((c, i) => {
        let w = draft.weights[i] * 14;
        ctx.fillStyle = c;
        ctx.fillRect(Math.floor(x), 0, Math.ceil(w + 1), 460);
        ctx.fillStyle = "#232323";
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        if (w > 85) ctx.fillText(c, x + w / 2, 505);
        x += w;
      });
      canvas.toBlob((b) => {
        if (b) download(name + ".png", b, "image/png");
      });
    }
    if (kind === "HEX") copy(draft.colors.join(", "), "HEX values copied");
    else notify(kind + " export prepared");
  };
  const backup = () => {
    download(
      "chroma-backup.json",
      JSON.stringify(
        {
          app: "Chroma",
          version: 2,
          projects,
          days,
          palettes: saved,
          draft,
          favorites,
          completed,
          notes,
        },
        null,
        2,
      ),
      "application/json",
    );
    notify("Backup exported");
  };
  const importFile = async (e) => {
    let file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 16e6) throw Error("File too large");
      let value = JSON.parse(await file.text());
      if (value.app === "Chroma" && Array.isArray(value.palettes)) {
        const palettes = value.palettes.map(validatePalette);
        if (palettes.some((p) => !p)) throw Error("Invalid palette");
        const restored = validatePalette(value.draft);
        setModal({
          type: "import",
          days: Array.isArray(value.days)
            ? value.days.filter(Number.isInteger)
            : [],
          projects: validateProjects(value.projects),
          palettes,
          restored,
          favorites: Array.isArray(value.favorites)
            ? value.favorites.filter(
                (n) => Number.isInteger(n) && n >= 1 && n <= 348,
              )
            : [],
          completed: Array.isArray(value.completed)
            ? value.completed.filter((id) => lessons.some((l) => l.id === id))
            : [],
          notes:
            value.notes && typeof value.notes === "object"
              ? Object.fromEntries(
                  Object.entries(value.notes)
                    .filter(
                      ([k, v]) =>
                        lessons.some((l) => l.id === k) &&
                        typeof v === "string",
                    )
                    .map(([k, v]) => [k, v.slice(0, 10000)]),
                )
              : {},
        });
      } else {
        let p = validatePalette(value);
        if (!p) throw Error("Expected palette JSON");
        setDraft(p);
        setSelected(0);
        setLocked([]);
        go("studio");
        notify("Palette imported");
      }
    } catch (err) {
      notify("Import failed: " + err.message);
    }
  };
  const selectedHex = draft.colors[Math.min(selected, draft.colors.length - 1)];
  const [hue, setHue] = useState(0);
  const hsl = rgbToHsl(hexToRgb(selectedHex));
  if (!hsl[1]) hsl[0] = hue;
  const near = nearestIndex(selectedHex, data.index);
  const metrics = paletteMetrics(draft.colors);
  const bg = draft.colors[draft.roles.background],
    txt = draft.colors[draft.roles.text],
    primary = draft.colors[draft.roles.primary],
    accent = draft.colors[draft.roles.accent],
    roleRatio = contrast(bg, txt);
  const filtered = useMemo(() => {
    let p = data.palettes.filter(
      (p) =>
        (sizeFilter === "all" || p.colors.length === Number(sizeFilter)) &&
        (profile === "all" || p.profiles.includes(profile)) &&
        (!onlyFav || favorites.includes(p.id)) &&
        (!archiveQuery ||
          formatId(p.id).includes(archiveQuery.replace("#", "").trim()) ||
          p.colors.some((c) =>
            c.toLowerCase().includes(archiveQuery.toLowerCase().trim()),
          )),
    );
    if (sort === "contrast") p.sort((a, b) => b.contrast - a.contrast);
    if (sort === "chroma") p.sort((a, b) => b.chroma - a.chroma);
    return p;
  }, [sizeFilter, profile, onlyFav, favorites, archiveQuery, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 24)),
    currentPage = Math.min(page, pageCount);
  const familyFilters = [
    ["all", "All colors", 1, 159],
    ["red", "Red & rose", 1, 38],
    ["yellow", "Yellow & earth", 39, 87],
    ["green", "Greens", 88, 110],
    ["blue", "Blues", 111, 133],
    ["purple", "Purples", 134, 153],
    ["neutral", "Neutrals", 154, 159],
  ];
  const family =
    familyFilters.find((x) => x[0] === indexFamily) || familyFilters[0];
  const colorResults = data.index.filter(
    (c) =>
      c.id >= family[2] &&
      c.id <= family[3] &&
      (c.name.toLowerCase().includes(indexQuery.toLowerCase()) ||
        c.hex.toLowerCase().includes(indexQuery.toLowerCase()) ||
        formatId(c.id).includes(indexQuery)),
  );
  const install = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      if (result.outcome === "accepted") notify("Installation accepted");
      setInstallPrompt(null);
    } else setModal({ type: "install" });
  };
  const roleColor = (r) => draft.colors[draft.roles[r]];
  const roleFix = () => {
    if (draft.roles.text === draft.roles.background) {
      let textIndex = draft.colors.findIndex(
        (_, i) => i !== draft.roles.background,
      );
      let colors = [...draft.colors];
      colors[textIndex] = accessibleText(bg, colors[textIndex]);
      patch({ colors, roles: { ...draft.roles, text: textIndex } });
    } else changeColor(draft.roles.text, accessibleText(bg, txt));
    notify("Text contrast adjusted; review all pairings");
  };
  const updateWeight = (i, value) => {
    let old = normalizeWeights(draft.weights, draft.colors.length),
      n = Math.min(100, Math.max(0, Number(value)));
    let remainder = 100 - n;
    let prev = 100 - old[i];
    old = old.map((v, j) =>
      j === i
        ? n
        : prev > 0
          ? (v * remainder) / prev
          : remainder / (old.length - 1),
    );
    patch({ weights: old });
  };
  const title = {
    ...areas,
    ...names,
    studio: "Palette studio",
    archive: "Wada archive",
    index: "Color index",
    saved: "My collection",
    learn: "Learn color",
  }[tab];
  function PaletteCard({ p, book = false }) {
    return (
      <article className="palette-card">
        <button
          className="palette-card-main"
          onClick={() =>
            book
              ? loadBook(p)
              : (setDraft(p),
                setSelected(0),
                setLocked([]),
                go("studio"),
                notify("Saved palette opened"))
          }
        >
          <div className="mini-palette">
            {p.colors.map((c, i) => (
              <span key={i} style={{ background: c }} />
            ))}
          </div>
          <div className="palette-card-info">
            <div>
              <h3>{book ? "Combination " + formatId(p.id) : p.name}</h3>
              <p>
                {book
                  ? "Book p. " + p.page + " · " + p.colors.length + " colors"
                  : p.colors.length + " colors · " + p.source}
              </p>
            </div>
            <ArrowUpRight size={17} />
          </div>
        </button>
        <div className="palette-card-footer">
          <button
            className="plain"
            onClick={() => copy(p.colors.join(", "), "HEX values copied")}
          >
            <Copy size={14} /> HEX
          </button>
          {book ? (
            <>
              <span
                className={"tiny-status " + (p.contrast >= 4.5 ? "pass" : "")}
              >
                {ratio(p.contrast)}:1 max
              </span>
              <button
                className={
                  "icon-button favorite " +
                  (favorites.includes(p.id) ? "active" : "")
                }
                aria-label={
                  favorites.includes(p.id)
                    ? "Remove favorite"
                    : "Favorite combination"
                }
                onClick={() => favorite(p.id)}
              >
                <Heart
                  size={17}
                  fill={favorites.includes(p.id) ? "currentColor" : "none"}
                />
              </button>
            </>
          ) : (
            <button
              className="icon-button danger"
              aria-label={"Delete " + p.name}
              onClick={() => setModal({ type: "delete", p })}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </article>
    );
  }
  return (
    <div className="app">
      <input
        accept=".json,application/json"
        ref={fileRef}
        type="file"
        hidden
        onChange={importFile}
      />
      <aside className={"sidebar " + (menu ? "shown" : "")}>
        <div className="brand">
          <div className="brand-icon">
            <span />
            <span />
            <span />
          </div>
          <div>
            <strong>
              chroma<span>.</span>
            </strong>
            <small>COLOR STUDIO</small>
          </div>
          <button
            className="icon-button mobile-close"
            onClick={() => setMenu(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <div className="sidebar-body">
          <span className="nav-eyebrow">WORKSPACE</span>
          <nav>
            {nav.map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => go(id)}
                className={"nav-link " + (tab === id ? "selected" : "")}
              >
                <Icon size={19} />
                <span>{label}</span>
                {id === "saved" && saved.length > 0 && (
                  <small>{saved.length}</small>
                )}
              </button>
            ))}
          </nav>
          <div className="sidebar-divider" />
          <span className="nav-eyebrow">TOOLS</span>
          <nav>
            <button className="nav-link" onClick={() => go("images")}>
              <ImagePlus size={19} />
              <span>Image studio</span>
            </button>
            <button
              className="nav-link"
              onClick={() => fileRef.current.click()}
            >
              <FolderOpen size={19} />
              <span>Import palette</span>
            </button>
            <button className="nav-link" onClick={backup}>
              <Download size={19} />
              <span>Backup collection</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="book-note">
            <div className="book-mark">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div>
              <strong>Inspired by Wada</strong>
              <p>348 combinations · 159 colors</p>
            </div>
          </div>
          <button className="nav-link install-link" onClick={install}>
            <Smartphone size={18} />
            <span>Install app</span>
            <ArrowUpRight size={15} />
          </button>
          <div className="sidebar-footer">
            <span>
              <span className={"status-dot " + (online ? "" : "offline")} />
              {online ? "Online" : "Offline"}
            </span>
            <button
              className="icon-button"
              aria-label="Toggle theme"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <small>v2.0</small>
          </div>
        </div>
      </aside>
      {menu && (
        <div className="mobile-overlay" onClick={() => setMenu(false)} />
      )}
      <main className="main">
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-button hamburger"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <button
              className="icon-button mobile-theme"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <button
              className="button secondary top-new"
              aria-label="New palette"
              onClick={() => {
                replaceColors(
                  ["#253B35", "#D8C5A0", "#BF4D39", "#789684"],
                  "Custom palette",
                  "Untitled palette",
                );
                go("studio");
                notify("New palette started");
              }}
            >
              <Plus size={17} />
              <span>New palette</span>
            </button>
            <button
              className="button primary"
              onClick={() => {
                go("studio");
                savePalette();
              }}
            >
              <Bookmark size={17} />
              <span>Save palette</span>
            </button>
          </div>
        </header>
        <div className="content">
          {failed && (
            <p role="alert">
              Device storage unavailable. Changes may be lost. Export a backup
              before closing.
            </p>
          )}
          <Workspace
            {...{
              tab,
              p: draft,
              projects,
              setProjects,
              patch,
              go,
              notify,
              download,
              copy,
              saved,
              replaceColors,
              loadBook,
              favorite,
              favorites,
              setLocked,
              setSelected,
              updateWeight,
              backup,
              exportFile,
            }}
          />
          <Lab
            {...{
              tab,
              p: draft,
              selected,
              setSelected,
              locked,
              patch,
              go,
              notify,
              copy,
              download,
            }}
          />
          {tab === "studio" && (
            <>
              <div className="page-title">
                <div>
                  <h1>
                    Palette studio<span>.</span>
                  </h1>
                  <p>Build color relationships. Test them in a design.</p>
                </div>
                <div className="page-title-actions">
                  <button
                    className="button secondary"
                    onClick={() => savePalette(true)}
                  >
                    Save copy
                  </button>
                  <button
                    className="button secondary"
                    onClick={undo}
                    disabled={!history.length}
                  >
                    <RotateCcw size={16} /> Undo
                  </button>
                  <div className="dropdown-wrap">
                    <button
                      className="button secondary"
                      onClick={() => setExportOpen(!exportOpen)}
                    >
                      <Download size={17} /> Export <ChevronDown size={15} />
                    </button>
                    {exportOpen && (
                      <div className="dropdown">
                        {[
                          "HEX",
                          "CSS",
                          "JSON",
                          "SVG",
                          "PNG",
                          "More formats",
                        ].map((k) => (
                          <button
                            key={k}
                            onClick={() =>
                              k === "More formats"
                                ? go("delivery")
                                : exportFile(k)
                            }
                          >
                            {k === "More formats"
                              ? k
                              : k === "HEX"
                                ? "Copy HEX values"
                                : "Download " + k}
                            <ArrowUpRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="quick">
                {Object.entries({ ...names, ...areas }).map(([k, v]) => (
                  <button key={k} onClick={() => go(k)}>
                    {v} ↗
                  </button>
                ))}
              </div>
              <div className="studio-grid">
                <section className="panel editor-panel">
                  <div className="panel-heading">
                    <div className="name-field">
                      <label htmlFor="palette-name">PALETTE NAME</label>
                      <input
                        id="palette-name"
                        value={draft.name}
                        onChange={(e) => patch({ name: e.target.value }, false)}
                        maxLength={100}
                        placeholder="Untitled palette"
                      />
                      <span className="source-label">{draft.source}</span>
                    </div>
                    <div className="editor-actions">
                      <button
                        className="button secondary compact"
                        onClick={random}
                      >
                        <Shuffle size={16} /> Shuffle
                      </button>
                      <button
                        className="icon-button outlined"
                        onClick={addColor}
                        disabled={draft.colors.length === 8}
                        aria-label="Add color"
                      >
                        <Plus size={19} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="large-palette"
                    style={{
                      gridTemplateColumns:
                        "repeat(" + draft.colors.length + ",minmax(0,1fr))",
                    }}
                  >
                    {draft.colors.map((c, i) => (
                      <div
                        key={i}
                        className={"swatch " + (selected === i ? "active" : "")}
                        style={{ background: c, color: bestText(c) }}
                      >
                        <button
                          className="swatch-select"
                          onClick={() => setSelected(i)}
                          aria-label={"Inspect color " + c}
                        >
                          <span className="swatch-number">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          {selected === i && (
                            <span className="selection-mark">
                              <Check size={14} />
                            </span>
                          )}
                          <span className="swatch-value">{c}</span>
                        </button>
                        <div className="swatch-controls">
                          <button
                            aria-label={
                              locked.includes(i) ? "Unlock color" : "Lock color"
                            }
                            onClick={() =>
                              setLocked((l) =>
                                l.includes(i)
                                  ? l.filter((x) => x !== i)
                                  : [...l, i],
                              )
                            }
                          >
                            {locked.includes(i) ? (
                              <Lock size={17} />
                            ) : (
                              <Unlock size={17} />
                            )}
                          </button>
                          <button
                            aria-label={"Copy " + c}
                            onClick={() => copy(c, c + " copied")}
                          >
                            <Copy size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="palette-meta">
                    <span>
                      <span className="status-dot" /> {draft.colors.length}{" "}
                      colors
                    </span>
                    <span>
                      {locked.length
                        ? locked.length + " locked"
                        : "Tap any swatch to edit"}
                    </span>
                    <button
                      className="plain"
                      onClick={() =>
                        copy(
                          draft.colors.join(", "),
                          "Palette HEX values copied",
                        )
                      }
                    >
                      <Copy size={14} /> Copy HEX
                    </button>
                  </div>
                  <div className="editor-bottom">
                    <div>
                      <label>HARMONY METHOD</label>
                      <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value)}
                        aria-label="Harmony method"
                      >
                        <option value="analogous">Analogous</option>
                        <option value="complementary">Complementary</option>
                        <option value="split">Split complementary</option>
                        <option value="triadic">Triadic</option>
                        <option value="tetradic">Tetradic</option>
                        <option value="monochrome">Monochromatic</option>
                        <option value="wada">Wada-inspired mixed tones</option>
                      </select>
                    </div>
                    <button className="button primary" onClick={generate}>
                      <RefreshCw size={16} /> Generate harmony
                    </button>
                  </div>
                </section>
                <section className="panel inspector">
                  <div className="panel-heading">
                    <div>
                      <div className="eyebrow">
                        COLOR {String(selected + 1).padStart(2, "0")}
                      </div>
                      <h2>Color inspector</h2>
                    </div>
                    <div
                      className="inspector-chip"
                      style={{ background: selectedHex }}
                    />
                  </div>
                  <div className="hex-editor">
                    <label
                      className="color-picker"
                      style={{ background: selectedHex }}
                    >
                      <input
                        aria-label="Pick color"
                        type="color"
                        value={selectedHex}
                        onChange={(e) => changeColor(selected, e.target.value)}
                      />
                      <Paintbrush
                        size={18}
                        style={{ color: bestText(selectedHex) }}
                      />
                    </label>
                    <input
                      aria-label="HEX color"
                      value={hexField}
                      onChange={(e) => setHexField(e.target.value)}
                      onBlur={() => {
                        let v = normalizeHex(hexField);
                        if (v) changeColor(selected, v);
                        else {
                          setHexField(selectedHex);
                          notify("Enter a valid HEX color");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                    <button
                      className="icon-button outlined"
                      aria-label="Copy selected HEX"
                      onClick={() => copy(selectedHex)}
                    >
                      <Copy size={17} />
                    </button>
                  </div>
                  <div className="hsl-controls">
                    {["Hue", "Saturation", "Lightness"].map((label, i) => (
                      <label className="range-label" key={label}>
                        <span>
                          {label}
                          <strong>
                            {Math.round(hsl[i])}
                            {i === 0 ? "°" : "%"}
                          </strong>
                        </span>
                        <input
                          type="range"
                          aria-label={label}
                          min="0"
                          max={i === 0 ? 360 : 100}
                          value={Math.round(hsl[i])}
                          style={{
                            "--range-bg":
                              i === 0
                                ? "linear-gradient(90deg,#f44,#ff4,#4f4,#4ff,#44f,#f4f,#f44)"
                                : i === 1
                                  ? "linear-gradient(90deg," +
                                    hslToHex(hsl[0], 0, hsl[2]) +
                                    "," +
                                    hslToHex(hsl[0], 100, hsl[2]) +
                                    ")"
                                  : "linear-gradient(90deg,#000," +
                                    hslToHex(hsl[0], hsl[1], 50) +
                                    ",#fff)",
                          }}
                          onChange={(e) => {
                            let arr = [...hsl];
                            arr[i] = +e.target.value;
                            setHue(arr[0]);
                            changeColor(selected, hslToHex(...arr));
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="rgb-line">
                    <span>RGB</span>
                    <code>{hexToRgb(selectedHex).join(", ")}</code>
                  </div>
                  <div className="nearest">
                    <span style={{ background: near.hex }} />
                    <div>
                      <small>Nearest sampled reference (estimate)</small>
                      <strong>{near.name}</strong>
                    </div>
                    <button
                      className="icon-button"
                      title="Use reference color"
                      aria-label="Use nearest reference"
                      onClick={() => changeColor(selected, near.hex)}
                    >
                      <ArrowUpRight size={17} />
                    </button>
                  </div>
                  <div className="swatch-edit">
                    <button
                      className="icon-button outlined"
                      disabled={selected === 0}
                      aria-label="Move color left"
                      onClick={() => moveColor(selected, -1)}
                    >
                      <MoveLeft size={18} />
                    </button>
                    <button
                      className="icon-button outlined"
                      disabled={selected === draft.colors.length - 1}
                      aria-label="Move color right"
                      onClick={() => moveColor(selected, 1)}
                    >
                      <MoveRight size={18} />
                    </button>
                    <button
                      className="button secondary danger compact"
                      disabled={draft.colors.length <= 2}
                      onClick={() => removeColor(selected)}
                    >
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                </section>
              </div>
              <div className="section-heading">
                <div>
                  <h2>In practice</h2>
                  <p>
                    Refine proportions, roles, and accessibility in context.
                  </p>
                </div>
              </div>
              <div className="practice-grid">
                <section className="panel proportion-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Color proportions</h3>
                      <p>Wada's area principle</p>
                    </div>
                    <SlidersHorizontal size={19} />
                  </div>
                  <div className="segmented">
                    {[
                      ["equal", "Equal"],
                      ["balanced", "Balanced"],
                      ["minimal", "Minimal accent"],
                    ].map(([k, l]) => (
                      <button
                        key={k}
                        onClick={() =>
                          patch({
                            weights: presetWeights(draft.colors.length, k),
                          })
                        }
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <div className="proportion-bar">
                    {draft.colors.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          background: c,
                          width: draft.weights[i] + "%",
                          color: bestText(c),
                        }}
                      >
                        {draft.weights[i] >= 12 &&
                          Math.round(draft.weights[i]) + "%"}
                      </div>
                    ))}
                  </div>
                  <div className="proportion-sliders">
                    {draft.colors.map((c, i) => (
                      <div className="proportion-row" key={i}>
                        <span className="color-dot" style={{ background: c }} />
                        <span>{c}</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={Math.round(draft.weights[i])}
                          aria-label={"Proportion for " + c}
                          onChange={(e) => updateWeight(i, e.target.value)}
                        />
                        <strong>{Math.round(draft.weights[i])}%</strong>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel roles-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Design roles</h3>
                      <p>Semantic color tokens</p>
                    </div>
                    <button
                      className="plain"
                      onClick={() => patch({ roles: autoRoles(draft.colors) })}
                    >
                      Auto assign
                    </button>
                  </div>
                  <div className="role-list">
                    {roles.map((r) => (
                      <label key={r} className="role-row">
                        <span style={{ background: roleColor(r) }} />
                        <span>{r[0].toUpperCase() + r.slice(1)}</span>
                        <select
                          aria-label={r + " role"}
                          value={draft.roles[r]}
                          onChange={(e) =>
                            patch({
                              roles: { ...draft.roles, [r]: +e.target.value },
                            })
                          }
                        >
                          {draft.colors.map((c, i) => (
                            <option key={i} value={i}>
                              {String(i + 1).padStart(2, "0")} · {c}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <div
                    className={
                      "contrast-summary " + (roleRatio >= 4.5 ? "pass" : "warn")
                    }
                  >
                    <div>
                      <span>Text / background</span>
                      <strong>{ratio(roleRatio)}:1</strong>
                    </div>
                    <span>
                      {roleRatio >= 4.5 ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <Info size={18} />
                      )}{" "}
                      {roleRatio >= 4.5
                        ? "AA normal text"
                        : "Needs improvement"}
                    </span>
                  </div>
                  {roleRatio < 4.5 && (
                    <button className="button secondary full" onClick={roleFix}>
                      Adjust text to 4.5:1
                    </button>
                  )}
                </section>
                <section className="panel preview-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Live design preview</h3>
                      <p>Apply your palette to real roles</p>
                    </div>
                    <Frame size={20} />
                  </div>
                  <div className="segmented">
                    {[
                      ["ui", "Interface"],
                      ["poster", "Poster"],
                      ["brand", "Brand"],
                    ].map(([k, l]) => (
                      <button
                        key={k}
                        className={preview === k ? "on" : ""}
                        onClick={() => setPreview(k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <div className="preview-content">
                    {preview === "ui" ? (
                      <>
                        <div className="preview-top">
                          <span>Theme simulation</span>
                          <div className="mini-segment">
                            <button
                              className={designMode === "light" ? "on" : ""}
                              onClick={() => setDesignMode("light")}
                              aria-label="Light UI preview"
                            >
                              <Sun size={15} />
                            </button>
                            <button
                              className={designMode === "dark" ? "on" : ""}
                              onClick={() => setDesignMode("dark")}
                              aria-label="Dark UI preview"
                            >
                              <Moon size={15} />
                            </button>
                          </div>
                        </div>
                        <UIPreview
                          colors={draft.colors}
                          roles={draft.roles}
                          mode={designMode}
                        />
                      </>
                    ) : preview === "poster" ? (
                      <PosterPreview
                        colors={draft.colors}
                        weights={draft.weights}
                      />
                    ) : (
                      <BrandPreview colors={draft.colors} roles={draft.roles} />
                    )}
                  </div>
                  <p className="preview-tip">
                    <Info size={14} /> Preview text uses role colors; theme
                    simulation may adapt its surface and text.
                  </p>
                </section>
              </div>
              <section className="panel matrix-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Contrast laboratory</h3>
                    <p>Relative luminance · WCAG-style thresholds</p>
                  </div>
                  <span className="score-pill">
                    {metrics.passing} / {metrics.pairs.length} pairs meet 4.5:1
                  </span>
                </div>
                <div className="matrix-layout">
                  <div className="matrix-scroll">
                    <table className="contrast-matrix">
                      <thead>
                        <tr>
                          <th>Text ↓</th>
                          {draft.colors.map((c, i) => (
                            <th key={i}>
                              <span style={{ background: c }} title={c} />
                              <small>{i + 1}</small>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {draft.colors.map((a, i) => (
                          <tr key={i}>
                            <th>
                              <span style={{ background: a }} title={a} />
                              <small>{i + 1}</small>
                            </th>
                            {draft.colors.map((b, j) => {
                              let r = contrast(a, b);
                              return (
                                <td
                                  key={j}
                                  className={
                                    i === j
                                      ? "diagonal"
                                      : r >= 4.5
                                        ? "aa"
                                        : r >= 3
                                          ? "large"
                                          : "fail"
                                  }
                                >
                                  <button
                                    title={a + " on " + b}
                                    disabled={i === j}
                                    onClick={() => {
                                      patch({
                                        roles: {
                                          ...draft.roles,
                                          text: i,
                                          background: j,
                                        },
                                      });
                                      setPreview("ui");
                                      notify(
                                        "Text and background roles applied",
                                      );
                                    }}
                                  >
                                    {i === j ? "—" : ratio(r)}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="matrix-notes">
                    <h4>Read the matrix</h4>
                    <p>
                      Choose any pair to apply it as your text and background
                      roles.
                    </p>
                    <span>
                      <i className="legend-marker aa" /> ≥ 4.5 normal text
                    </span>
                    <span>
                      <i className="legend-marker large" /> 3.0–4.49 large text
                    </span>
                    <span>
                      <i className="legend-marker fail" /> Below 3.0
                    </span>
                    <p>
                      Contrast is one part of accessibility. Check actual
                      typography, states, and non-color cues.
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
          {tab === "archive" && (
            <>
              <div className="page-title">
                <div>
                  <h1>
                    Wada archive<span>.</span>
                  </h1>
                  <p>
                    348 sampled combinations from the 2010 edition of A
                    Dictionary of Color Combinations.
                  </p>
                </div>
                <button
                  className="button secondary"
                  onClick={() =>
                    loadBook(data.palettes[Math.floor(Math.random() * 348)])
                  }
                >
                  <Shuffle size={16} /> Surprise me
                </button>
              </div>
              <div className="archive-toolbar panel">
                <div className="search-box">
                  <Search size={19} />
                  <input
                    placeholder="Search number or HEX…"
                    value={archiveQuery}
                    onChange={(e) => setArchiveQuery(e.target.value)}
                    aria-label="Search combinations"
                  />
                </div>
                <div className="filter-row">
                  <div className="segmented">
                    {[
                      ["all", "All"],
                      ["2", "2 colors"],
                      ["3", "3 colors"],
                      ["4", "4 colors"],
                    ].map(([k, l]) => (
                      <button
                        key={k}
                        className={sizeFilter === k ? "on" : ""}
                        onClick={() => setSizeFilter(k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Palette profile"
                    value={profile}
                    onChange={(e) => setProfile(e.target.value)}
                  >
                    <option value="all">All profiles</option>
                    {Object.entries(profileNames).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort combinations"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="id">Book order</option>
                    <option value="contrast">Most contrast</option>
                    <option value="chroma">Highest chroma</option>
                  </select>
                  <button
                    className={
                      "button secondary " + (onlyFav ? "active-filter" : "")
                    }
                    onClick={() => setOnlyFav(!onlyFav)}
                  >
                    <Heart size={16} fill={onlyFav ? "currentColor" : "none"} />{" "}
                    Favorites
                  </button>
                </div>
              </div>
              <div className="results-line">
                <span>
                  {filtered.length}{" "}
                  {filtered.length === 1 ? "combination" : "combinations"}
                </span>
                <span>Sampled digital values · approximate</span>
              </div>
              <div className="archive-grid">
                {filtered
                  .slice((currentPage - 1) * 24, currentPage * 24)
                  .map((p) => (
                    <PaletteCard book p={p} key={p.id} />
                  ))}
              </div>
              {!filtered.length && (
                <Empty
                  icon={Search}
                  title="No combinations found"
                  text="Try another combination number or reset the filters."
                  action="Reset filters"
                  onAction={() => {
                    setArchiveQuery("");
                    setSizeFilter("all");
                    setProfile("all");
                    setOnlyFav(false);
                  }}
                />
              )}
              <div className="pagination">
                <button
                  className="button secondary"
                  disabled={currentPage <= 1}
                  onClick={() => {
                    setPage(currentPage - 1);
                    window.scrollTo(0, 0);
                  }}
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span>
                  Page {currentPage} of {pageCount}
                </span>
                <button
                  className="button secondary"
                  disabled={currentPage >= pageCount}
                  onClick={() => {
                    setPage(currentPage + 1);
                    window.scrollTo(0, 0);
                  }}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
          {tab === "index" && (
            <>
              <div className="page-title">
                <div>
                  <h1>
                    Color index<span>.</span>
                  </h1>
                  <p>
                    159 numbered reference swatches. Select a color to use,
                    inspect or add.
                  </p>
                </div>
              </div>
              <div className="panel archive-toolbar">
                <div className="search-box">
                  <Search size={19} />
                  <input
                    aria-label="Search color index"
                    placeholder="Search name, number or HEX…"
                    value={indexQuery}
                    onChange={(e) => setIndexQuery(e.target.value)}
                  />
                </div>
                <div className="family-filters">
                  {familyFilters.map(([k, l]) => (
                    <button
                      key={k}
                      className={
                        "button secondary compact " +
                        (k === indexFamily ? "active-filter" : "")
                      }
                      onClick={() => setIndexFamily(k)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="results-line">
                <span>{colorResults.length} colors</span>
                <span>Printed names & CMYK are best-effort transcriptions</span>
              </div>
              <div className="index-grid">
                {colorResults.map((c) => (
                  <button
                    className="index-card"
                    key={c.id}
                    onClick={() => setModal({ type: "color", c })}
                  >
                    <div
                      className="index-swatch"
                      style={{ background: c.hex, color: bestText(c.hex) }}
                    >
                      <span>{formatId(c.id)}</span>
                      <Copy size={15} />
                    </div>
                    <div className="index-info">
                      <strong>{c.name}</strong>
                      <code>{c.hex}</code>
                    </div>
                  </button>
                ))}
              </div>
              {!colorResults.length && (
                <Empty
                  icon={Search}
                  title="No colors found"
                  text="Try a different search or color family."
                  action="Reset search"
                  onAction={() => {
                    setIndexQuery("");
                    setIndexFamily("all");
                  }}
                />
              )}
            </>
          )}
          {tab === "saved" && (
            <>
              <div className="page-title">
                <div>
                  <h1>
                    My collection<span>.</span>
                  </h1>
                  <p>
                    {saved.length} saved palettes · kept locally on this device.
                  </p>
                </div>
                <div className="page-title-actions">
                  <button
                    className="button secondary"
                    onClick={() => fileRef.current.click()}
                  >
                    <Upload size={16} /> Import
                  </button>
                  <button className="button primary" onClick={backup}>
                    <Download size={16} /> Backup
                  </button>
                </div>
              </div>
              {versions.length > 0 && (
                <details
                  className="panel"
                  style={{ padding: 16, marginBottom: 18 }}
                >
                  <summary>Previous saves · last 30 on this device</summary>
                  <p>
                    Open a previous version as a new draft. History is local and
                    excluded from backups.
                  </p>
                  {versions.map((v, i) => (
                    <div key={i}>
                      <button
                        className="button secondary"
                        onClick={() => {
                          patch({ ...v, id: uid() });
                          setLocked([]);
                          setSelected(0);
                          go("studio");
                        }}
                      >
                        {v.name} · {new Date(v.created).toLocaleString()}
                      </button>
                    </div>
                  ))}
                  <button
                    className="plain"
                    onClick={() => {
                      if (
                        confirm("Clear all previous versions on this device?")
                      )
                        setVersions([]);
                    }}
                  >
                    Clear version history
                  </button>
                </details>
              )}
              {saved.length ? (
                <div className="archive-grid">
                  {saved.map((p) => (
                    <PaletteCard p={p} key={p.id} />
                  ))}
                </div>
              ) : (
                <Empty
                  icon={Bookmark}
                  title="Your palette collection is empty"
                  text="Create or adapt a palette in Studio, then save it here for the next project."
                  action="Open Studio"
                  onAction={() => go("studio")}
                />
              )}
              <div className="section-heading">
                <div>
                  <h2>Wada favorites</h2>
                  <p>{favorites.length} bookmarked book combinations</p>
                </div>
                <button
                  className="button secondary"
                  onClick={() => {
                    setOnlyFav(true);
                    go("archive");
                  }}
                >
                  View all <ArrowRight size={15} />
                </button>
              </div>
              <div className="archive-grid">
                {data.palettes
                  .filter((p) => favorites.includes(p.id))
                  .map((p) => (
                    <PaletteCard book p={p} key={p.id} />
                  ))}
              </div>
              {!favorites.length && (
                <div className="panel small-empty">
                  Heart any combination in the Wada archive to keep it close.
                </div>
              )}
            </>
          )}
          {tab === "learn" && (
            <>
              <div className="page-title">
                <div>
                  <h1>
                    Learn color<span>.</span>
                  </h1>
                  <p>
                    Six practical lessons inspired by Wada’s composition
                    principles.
                  </p>
                </div>
              </div>
              <Practice {...{ p: draft, days, setDays, go }} />
              <div className="learning-summary panel">
                <div>
                  <strong>
                    {completed.length} / {lessons.length} lessons completed
                  </strong>
                  <p>Learn by applying colors, not memorizing them.</p>
                </div>
                <div className="progress-track">
                  <span
                    style={{
                      width: (completed.length / lessons.length) * 100 + "%",
                    }}
                  />
                </div>
              </div>
              <div className="lesson-grid">
                {lessons.map((l, i) => (
                  <article className="panel lesson" key={l.id}>
                    <button
                      className="lesson-head"
                      onClick={() =>
                        setLessonOpen(lessonOpen === l.id ? "" : l.id)
                      }
                    >
                      <span
                        className={
                          "lesson-num " +
                          (completed.includes(l.id) ? "done" : "")
                        }
                      >
                        {completed.includes(l.id) ? (
                          <Check size={20} />
                        ) : (
                          String(i + 1).padStart(2, "0")
                        )}
                      </span>
                      <div>
                        <h3>{l.title}</h3>
                        <p>
                          {l.sub} ·{" "}
                          {l.page === "Modern application"
                            ? l.page
                            : "Book pp. " + l.page}
                        </p>
                      </div>
                      <ChevronDown
                        size={18}
                        className={lessonOpen === l.id ? "rotate" : ""}
                      />
                    </button>
                    {lessonOpen === l.id && (
                      <div className="lesson-body">
                        <p>{l.text}</p>
                        <div className="exercise">
                          <strong>
                            <Lightbulb size={17} /> Try this
                          </strong>
                          <p>{l.exercise}</p>
                        </div>
                        <button
                          className="button secondary"
                          onClick={() =>
                            loadBook(
                              data.palettes.find((p) => p.id === l.palette),
                            )
                          }
                        >
                          Open exercise palette <ArrowUpRight size={15} />
                        </button>
                        <label className="note-field">
                          Reflection
                          <textarea
                            placeholder="What worked? What would you change?"
                            value={notes[l.id] || ""}
                            onChange={(e) =>
                              setNotes((n) => ({
                                ...n,
                                [l.id]: e.target.value,
                              }))
                            }
                          />
                        </label>
                        <button
                          className="button primary"
                          onClick={() =>
                            setCompleted((a) =>
                              a.includes(l.id)
                                ? a.filter((x) => x !== l.id)
                                : [...a, l.id],
                            )
                          }
                        >
                          {completed.includes(l.id) ? (
                            <>
                              <RotateCcw size={16} /> Mark incomplete
                            </>
                          ) : (
                            <>
                              <Check size={16} /> Complete lesson
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              <div className="panel source-panel">
                <Info size={20} />
                <div>
                  <h3>About the source</h3>
                  <p>
                    Sanzo Wada, <i>A Dictionary of Color Combinations</i>{" "}
                    (Seigensha, 2010), based on the 1933–34 collection. Palette
                    colors are sampled RGB approximations from your supplied
                    PDF; they are not calibrated paint or print values. The
                    lessons and classifications are contemporary
                    interpretations, not original quoted text. For print
                    production, use a color-managed proof.
                  </p>
                </div>
              </div>
            </>
          )}
          <footer className="footer">
            <span>Chroma · Color relationships, thoughtfully applied.</span>
            <span>Offline-first · Your palettes stay on this device</span>
          </footer>
        </div>
      </main>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-label="Chroma dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              aria-label="Close dialog"
              onClick={() => setModal(null)}
            >
              <X />
            </button>
            {modal.type === "color" && (
              <>
                <div
                  className="modal-color"
                  style={{
                    background: modal.c.hex,
                    color: bestText(modal.c.hex),
                  }}
                >
                  <strong>{modal.c.hex}</strong>
                  <span>INDEX {formatId(modal.c.id)}</span>
                </div>
                <h2>{modal.c.name}</h2>
                <p>
                  Reference number {modal.c.id} · Printed page {modal.c.page}
                </p>
                <div className="modal-data">
                  <span>
                    Sampled RGB{" "}
                    <strong>{hexToRgb(modal.c.hex).join(", ")}</strong>
                  </span>
                  <span>
                    Printed CMYK (transcribed){" "}
                    <strong>{modal.c.cmyk.join(" / ")}</strong>
                  </span>
                </div>
                <p className="muted">
                  Values approximate the scan.{" "}
                  {modal.c.id === 52 ? "The English name is uncertain." : ""}
                </p>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => copy(modal.c.hex)}
                  >
                    Copy HEX
                  </button>
                  <button
                    className="button secondary"
                    onClick={() => {
                      addIndex(modal.c.hex);
                      setModal(null);
                    }}
                  >
                    <Plus size={16} /> Add color
                  </button>
                  <button
                    className="button primary"
                    onClick={() => {
                      changeColor(selected, modal.c.hex);
                      go("studio");
                      setModal(null);
                      notify("Selected color replaced");
                    }}
                  >
                    Replace selected
                  </button>
                </div>
              </>
            )}
            {modal.type === "delete" && (
              <>
                <h2>Delete this palette?</h2>
                <p>
                  “{modal.p.name}” will be removed from your local collection.
                  Your current studio remains unchanged.
                </p>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="button destructive"
                    onClick={() => {
                      setSaved((s) => s.filter((p) => p.id !== modal.p.id));
                      setModal(null);
                      notify("Palette deleted");
                    }}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
            {modal.type === "import" && (
              <>
                <h2>Restore backup</h2>
                <p>
                  Merge {modal.projects.length} projects,{" "}
                  {modal.palettes.length} palettes, favorites and learning
                  progress into your existing collection. Imported matching IDs
                  will replace the corresponding saved versions.
                </p>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="button primary"
                    onClick={() => {
                      setDays((old) => [...new Set([...old, ...modal.days])]);
                      setProjects((old) => [
                        ...new Map(
                          [...old, ...modal.projects].map((x) => [x.id, x]),
                        ).values(),
                      ]);
                      setSaved((s) => {
                        const map = new Map(s.map((p) => [p.id, p]));
                        modal.palettes.forEach((p) => map.set(p.id, p));
                        return [...map.values()];
                      });
                      setFavorites((f) => [
                        ...new Set([...f, ...modal.favorites]),
                      ]);
                      setCompleted((c) => [
                        ...new Set([...c, ...modal.completed]),
                      ]);
                      setNotes((n) => ({ ...n, ...modal.notes }));
                      if (modal.restored) {
                        setDraft(modal.restored);
                        setSelected(0);
                        setLocked([]);
                      }
                      setModal(null);
                      notify("Backup merged");
                      go("saved");
                    }}
                  >
                    Merge backup
                  </button>
                </div>
              </>
            )}
            {modal.type === "install" && (
              <>
                <h2>Install Chroma</h2>
                <p>
                  On Android Chrome, open the browser menu and choose{" "}
                  <b>Install app</b> or <b>Add to Home screen</b>. On desktop,
                  look for the install icon in the address bar or browser menu.
                  On iOS Safari, use Share → Add to Home Screen.
                </p>
                <p>
                  Install from the published HTTPS site after the first load. If
                  the option is unavailable, you can still use the app in your
                  browser.
                </p>
                <button
                  className="button primary"
                  onClick={() => setModal(null)}
                >
                  Got it
                </button>
              </>
            )}
            {modal.type === "copy" && (
              <>
                <h2>Copy values</h2>
                <p>
                  Clipboard access isn't available. Select and copy the values
                  manually.
                </p>
                <textarea
                  readOnly
                  value={modal.text}
                  autoFocus
                  onFocus={(e) => e.target.select()}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function Empty({ icon: Icon, title, text, action, onAction }) {
  return (
    <div className="empty panel">
      <Icon size={33} />
      <h3>{title}</h3>
      <p>{text}</p>
      <button className="button primary" onClick={onAction}>
        {action}
      </button>
    </div>
  );
}
function UIPreview({ colors, roles, mode }) {
  let bg = colors[roles.background],
    text = colors[roles.text],
    primary = colors[roles.primary],
    accent = colors[roles.accent];
  if (mode === "dark") {
    bg = mix(bg, "#101613", 0.82);
    text = accessibleText(bg, text);
  }
  const surface = mix(
    bg,
    mode === "dark" ? "#FFFFFF" : "#FFFFFF",
    mode === "dark" ? 0.07 : 0.18,
  );
  return (
    <div className="ui-mock" style={{ background: bg, color: text }}>
      <div className="mock-nav">
        <div className="mock-logo" style={{ background: primary }} />
        <b>Forma.</b>
        <span style={{ opacity: 0.65 }}>Overview</span>
        <span className="mock-avatar" style={{ background: accent }} />
      </div>
      <div className="mock-body" style={{ background: surface }}>
        <small>MONTHLY ACTIVITY</small>
        <div className="mock-value">
          12,840<span style={{ color: text }}>+8.4%</span>
        </div>
        <div className="mock-chart">
          {[35, 52, 43, 65, 48, 80, 72, 93].map((h, i) => (
            <div
              key={i}
              style={{
                height: h + "%",
                background: i === 7 ? accent : primary,
                opacity: i === 7 ? 1 : 0.9,
              }}
            />
          ))}
        </div>
        <div className="mock-bottom">
          <span>Performance report</span>
          <button
            tabIndex={-1}
            inert={true}
            style={{ background: primary, color: bestText(primary) }}
          >
            View details
          </button>
        </div>
      </div>
    </div>
  );
}
function PosterPreview({ colors, weights }) {
  const dominant = weights.indexOf(Math.max(...weights)),
    bg = colors[dominant],
    others = colors.filter((_, i) => i !== dominant);
  return (
    <div
      className="poster-mock"
      style={{ background: bg, color: bestText(bg) }}
    >
      <div className="poster-top">
        <span>FORM & COLOR</span>
        <span>STUDIO EDITION</span>
      </div>
      <div
        style={{
          position: "absolute",
          inset: "15% 4% auto auto",
          width: "55%",
        }}
      >
        <Study p={{ colors, weights }} style="Bands" />
      </div>
      <div className="poster-text">
        Color
        <br />
        in motion.
      </div>
      <span className="poster-caption">
        An exploration of shape, contrast and proportion.
      </span>
    </div>
  );
}
function BrandPreview({ colors, roles }) {
  const bg = colors[roles.background],
    text = colors[roles.text],
    primary = colors[roles.primary],
    accent = colors[roles.accent];
  return (
    <div
      className="brand-mock"
      style={{ background: mix(bg, "#808080", 0.15), color: text }}
    >
      <div className="brand-card" style={{ background: bg, color: text }}>
        <div className="brand-mark">
          <span style={{ background: primary }} />
          <span style={{ background: accent }} />
          <span style={{ background: text }} />
        </div>
        <strong>nami.</strong>
        <small>DESIGN STUDIO</small>
      </div>
      <div
        className="brand-card alt"
        style={{ background: primary, color: bestText(primary) }}
      >
        <strong>nami.</strong>
        <div style={{ display: "flex", gap: 3 }}>
          {colors.map((c, i) => (
            <span key={i} style={{ width: 13, height: 28, background: c }} />
          ))}
        </div>
        <small>IDENTITY SYSTEM</small>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register(new URL("./sw.js", document.baseURI))
      .catch((err) => console.warn("Offline setup could not complete:", err)),
  );
}
