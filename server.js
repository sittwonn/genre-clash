const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Redis } = require("@upstash/redis");

const app = express();
const PORT = process.env.PORT || 3000;
const STATE_KEY = "genre-clash:state:v1";
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = Boolean(UPSTASH_URL && UPSTASH_TOKEN);

if (process.env.NODE_ENV === "production" && !useRedis) {
  throw new Error(
    "Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN. Configure both in the hosting service environment variables."
  );
}

const redis = useRedis ? new Redis({ url: UPSTASH_URL, token: UPSTASH_TOKEN }) : null;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "state.json");

const GENRES = [
  "Gothic Rock", "Country", "Disco", "Emo", "Hip-Hop",
  "Classical", "R&B", "Punk", "Glam Rock", "Jazz",
  "Grunge", "Heavy Metal", "Synthwave", "Reggae", "Funk"
];

// The whole draw runs inside Redis as one atomic operation. This prevents
// two participants from receiving the same last available genre.
const DRAW_SCRIPT = `
local raw = redis.call("GET", KEYS[1])
local state = raw and cjson.decode(raw) or { draws = {} }

for _, draw in ipairs(state.draws) do
  if draw.nameKey == ARGV[1] then
    return cjson.encode({ genre = draw.genre, alreadyDrawn = true })
  end
end

local genres = cjson.decode(ARGV[3])
local used = {}
for _, draw in ipairs(state.draws) do
  used[draw.genre] = true
end

local remaining = {}
for _, genre in ipairs(genres) do
  if not used[genre] then
    table.insert(remaining, genre)
  end
end

if #remaining == 0 then
  return cjson.encode({ error = "all" })
end

local randomValue = tonumber(ARGV[5]) or 1
local index = (randomValue % #remaining) + 1
local genre = remaining[index]

table.insert(state.draws, {
  name = ARGV[2],
  nameKey = ARGV[1],
  genre = genre,
  createdAt = ARGV[4]
})
redis.call("SET", KEYS[1], cjson.encode(state))
return cjson.encode({ genre = genre, alreadyDrawn = false })
`;

function loadLocalState() {
  try {
    const saved = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (saved && Array.isArray(saved.draws)) return saved;
  } catch (_) {
    // A fresh local state is created when no valid local file exists.
  }
  return { draws: [] };
}

let localState = { draws: [] };
if (!useRedis) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  localState = loadLocalState();
}

function saveLocalState() {
  const temporaryFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(localState, null, 2));
  fs.renameSync(temporaryFile, DATA_FILE);
}

async function readState() {
  if (!redis) return localState;
  const saved = await redis.get(STATE_KEY);
  if (!saved) return { draws: [] };
  if (typeof saved === "string") return JSON.parse(saved);
  return saved;
}

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/status", async (_req, res) => {
  try {
    const state = await readState();
    const used = new Set(state.draws.map(draw => draw.genre));
    res.json({ total: GENRES.length, remaining: Math.max(0, GENRES.length - used.size) });
  } catch (error) {
    console.error("Could not read draw status:", error);
    res.status(503).json({ error: "Не вдалося зв’язатися зі сховищем результатів. Спробуй ще раз." });
  }
});

app.post("/api/draw", async (req, res) => {
  const name = String(req.body?.name || "").trim().replace(/\s+/g, " ").normalize("NFC");
  if (!name || name.length > 40) {
    return res.status(400).json({ error: "Введи ім’я (до 40 символів)." });
  }

  const nameKey = name.toLocaleLowerCase("uk-UA").normalize("NFC");

  try {
    let result;

    if (redis) {
      const rawResult = await redis.eval(
        DRAW_SCRIPT,
        [STATE_KEY],
        [nameKey, name, JSON.stringify(GENRES), new Date().toISOString(), String(crypto.randomInt(0, 2147483647))]
      );
      result = typeof rawResult === "string" ? JSON.parse(rawResult) : rawResult;
    } else {
      const existing = localState.draws.find(draw => draw.nameKey === nameKey);
      if (existing) {
        result = { genre: existing.genre, alreadyDrawn: true };
      } else {
        const used = new Set(localState.draws.map(draw => draw.genre));
        const remaining = GENRES.filter(genre => !used.has(genre));
        if (!remaining.length) result = { error: "all" };
        else {
          const genre = remaining[crypto.randomInt(0, remaining.length)];
          localState.draws.push({ name, nameKey, genre, createdAt: new Date().toISOString() });
          saveLocalState();
          result = { genre, alreadyDrawn: false };
        }
      }
    }

    if (result.error === "all") {
      return res.status(409).json({ error: "Усі жанри вже розібрали!" });
    }
    return res.json(result);
  } catch (error) {
    console.error("Could not complete genre draw:", error);
    return res.status(503).json({ error: "Не вдалося зберегти результат. Перевір з’єднання та спробуй ще раз." });
  }
});

app.listen(PORT, () => {
  console.log(`Genre Clash running on port ${PORT} (${redis ? "Upstash persistence" : "local file storage"})`);
});
