const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "state.json");

const GENRES = [
  "Gothic Rock", "Country", "Disco", "Emo", "Hip-Hop",
  "Classical", "R&B", "Punk", "Glam Rock", "Jazz",
  "Grunge", "Heavy Metal", "Synthwave", "Reggae", "Funk"
];

fs.mkdirSync(DATA_DIR, { recursive: true });
function loadState() {
  try {
    const s = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (Array.isArray(s.draws)) return s;
  } catch (_) {}
  return { draws: [] };
}
let state = loadState();
function saveState() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  const used = new Set(state.draws.map(d => d.genre));
  res.json({ total: GENRES.length, remaining: GENRES.length - used.size });
});

app.post("/api/draw", (req, res) => {
  const name = String(req.body?.name || "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 40) {
    return res.status(400).json({ error: "Введи ім’я (до 40 символів)." });
  }
  const existing = state.draws.find(d => d.name.toLocaleLowerCase("uk") === name.toLocaleLowerCase("uk"));
  if (existing) return res.json({ genre: existing.genre, alreadyDrawn: true });

  const used = new Set(state.draws.map(d => d.genre));
  const remaining = GENRES.filter(g => !used.has(g));
  if (!remaining.length) return res.status(409).json({ error: "Усі жанри вже розібрали!" });

  const genre = remaining[Math.floor(Math.random() * remaining.length)];
  state.draws.push({ name, genre, createdAt: new Date().toISOString() });
  saveState();
  res.json({ genre, alreadyDrawn: false });
});

app.listen(PORT, () => console.log(`Genre Clash running on ${PORT}`));
