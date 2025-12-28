// Discover Canada Flashcards (static, GitHub Pages friendly)
const DEFAULT_CSV = "flashcards.csv"; // rename your deck to this for zero-config
const LS_KEY = "dc_flashcards_state_v1";

let allCards = [];
let viewCards = [];
let index = 0;
let isBack = false;

const el = (id) => document.getElementById(id);

function saveState(extra = {}) {
  const state = {
    index,
    isBack,
    tag: el("tagFilter").value || "",
    search: el("searchInput").value || "",
    deckName: el("deckName").textContent || "default",
    ...extra,
  };
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}

function parseCSV(text) {
  // Simple CSV parser that handles quotes and commas.
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cur += '"'; i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (ch !== "\r") cur += ch;
    }
  }
  row.push(cur);
  rows.push(row);

  // Trim trailing empty row
  while (rows.length && rows[rows.length - 1].every((c) => (c || "").trim() === "")) rows.pop();

  if (!rows.length) return [];
  const header = rows[0].map((h) => (h || "").trim().toLowerCase());
  const data = rows.slice(1);

  const idx = {
    id: header.indexOf("id"),
    front: header.indexOf("front"),
    back: header.indexOf("back"),
    type: header.indexOf("type"),
    tags: header.indexOf("tags"),
    page: header.indexOf("page"),
  };

  // Require front/back at minimum
  if (idx.front < 0 || idx.back < 0) {
    throw new Error("CSV must include columns: front, back (optional: id, type, tags, page).");
  }

  return data
    .filter((r) => (r[idx.front] || "").trim() && (r[idx.back] || "").trim())
    .map((r, n) => ({
      id: idx.id >= 0 ? r[idx.id] : String(n),
      front: r[idx.front],
      back: r[idx.back],
      type: idx.type >= 0 ? r[idx.type] : "",
      tags: idx.tags >= 0 ? r[idx.tags] : "",
      page: idx.page >= 0 ? r[idx.page] : "",
    }));
}

function buildTagOptions(cards) {
  const sel = el("tagFilter");
  const tags = new Set();
  cards.forEach((c) => (c.tags || "").split(/[,|]/).forEach((t) => {
    const x = (t || "").trim();
    if (x) tags.add(x);
  }));
  const opts = ["", ...Array.from(tags).sort((a,b)=>a.localeCompare(b))];

  sel.innerHTML = "";
  opts.forEach((t) => {
    const o = document.createElement("option");
    o.value = t;
    o.textContent = t ? t : "All";
    sel.appendChild(o);
  });
}

function applyFilters() {
  const tag = el("tagFilter").value.trim();
  const q = el("searchInput").value.trim().toLowerCase();

  viewCards = allCards.filter((c) => {
    const tagOk = !tag || (c.tags || "").split(/[,|]/).map((x)=>x.trim()).includes(tag);
    const qOk = !q || (c.front || "").toLowerCase().includes(q) || (c.back || "").toLowerCase().includes(q);
    return tagOk && qOk;
  });

  if (index >= viewCards.length) index = Math.max(0, viewCards.length - 1);
  updateUI();
  saveState();
}

function setFace(back) {
  isBack = back;
  el("faceFront").classList.toggle("hidden", back);
  el("faceBack").classList.toggle("hidden", !back);
  saveState();
}

function currentCard() {
  if (!viewCards.length) return null;
  return viewCards[index];
}

function updateUI() {
  el("total").textContent = String(viewCards.length);
  el("idx").textContent = viewCards.length ? String(index + 1) : "0";

  const c = currentCard();
  if (!c) {
    el("faceFront").textContent = "No cards match your filters. Try clearing Tag filter / Search.";
    el("faceBack").textContent = "";
    el("typeBadge").textContent = "—";
    el("tagBadge").textContent = "—";
    el("pageBadge").textContent = "—";
    setFace(false);
    return;
  }

  el("faceFront").textContent = c.front;
  el("faceBack").textContent = c.back;
  el("typeBadge").textContent = c.type || "card";
  el("tagBadge").textContent = c.tags || "—";
  el("pageBadge").textContent = c.page || "—";

  // Keep current face
  el("faceFront").classList.toggle("hidden", isBack);
  el("faceBack").classList.toggle("hidden", !isBack);
}

function nextCard() {
  if (!viewCards.length) return;
  index = (index + 1) % viewCards.length;
  setFace(false);
  updateUI();
  saveState();
}

function prevCard() {
  if (!viewCards.length) return;
  index = (index - 1 + viewCards.length) % viewCards.length;
  setFace(false);
  updateUI();
  saveState();
}

function shuffleDeck() {
  // Fisher-Yates shuffle (shuffles viewCards only)
  for (let i = viewCards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [viewCards[i], viewCards[j]] = [viewCards[j], viewCards[i]];
  }
  index = 0;
  setFace(false);
  updateUI();
  saveState({ shuffled: true });
}

async function loadDefaultCSV() {
  const res = await fetch(DEFAULT_CSV, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not fetch ${DEFAULT_CSV}. Place it next to index.html.`);
  const text = await res.text();
  loadFromCSVText(text, "default");
}

function loadFromCSVText(text, deckName) {
  allCards = parseCSV(text);
  el("deckName").textContent = deckName;
  buildTagOptions(allCards);
  index = 0;
  isBack = false;
  // restore filters
  const state = loadState();
  if (state && typeof state.tag === "string") el("tagFilter").value = state.tag;
  if (state && typeof state.search === "string") el("searchInput").value = state.search;
  applyFilters();
  // restore index/face
  if (state && Number.isFinite(state.index)) index = Math.min(Math.max(0, state.index), Math.max(0, viewCards.length - 1));
  if (state && typeof state.isBack === "boolean") isBack = state.isBack;
  updateUI();
  saveState();
}

function wireEvents() {
  el("fileInput").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    loadFromCSVText(text, file.name.replace(/\.[^.]+$/, ""));
  });

  el("reloadBtn").addEventListener("click", async () => {
    try { await loadDefaultCSV(); }
    catch (err) { alert(err.message || String(err)); }
  });

  el("shuffleBtn").addEventListener("click", () => shuffleDeck());

  el("tagFilter").addEventListener("change", () => applyFilters());
  el("searchInput").addEventListener("input", () => applyFilters());

  el("nextBtn").addEventListener("click", () => nextCard());
  el("prevBtn").addEventListener("click", () => prevCard());
  el("flipBtn").addEventListener("click", () => setFace(!isBack));

  el("card").addEventListener("click", () => setFace(!isBack));
  el("card").addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); setFace(!isBack); }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") nextCard();
    else if (e.key === "ArrowLeft") prevCard();
    else if (e.key === " ") { e.preventDefault(); setFace(!isBack); }
  });
}

async function main() {
  wireEvents();

  // Try to load default CSV; if not present, show instructions
  try {
    await loadDefaultCSV();
  } catch {
    el("faceFront").textContent =
      "Place a CSV named 'flashcards.csv' next to index.html (or use Upload CSV).";
    el("faceBack").textContent = "";
  }
  updateUI();
}

main();
