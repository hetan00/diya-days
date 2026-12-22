// In the project root, run: node --env-file=.env.local scripts/import-2027.mjs
// Re-run to resume. Add --refresh to deliberately request all twelve months again.
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const year = 2027;
const destination = join(root, "data", "calendar-2027.json");
const draft = join(root, "node_modules", ".cache", "diya-days", "london-2027");
const refresh = process.argv.includes("--refresh");
const key = process.env.LIFEASTRO_API_KEY?.trim();
const source = {
  label: "LifeAstroAPI · London",
  url: "https://lifeastroapi.com/hindu-calendar/london/2027/",
  timeZone: "Europe/London",
  lat: 51.5074, lon: -0.1278, monthSystem: "amanta",
};

async function fetchMonth(month) {
  const url = new URL("https://api.lifeastroapi.com/v1/festivals/month");
  url.search = new URLSearchParams({
    year: String(year), month: String(month), locale: "en",
    lat: String(source.lat), lon: String(source.lon),
    tz: source.timeZone, month_system: source.monthSystem,
  }).toString();
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + key },
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const hint = {
      401: "Check LIFEASTRO_API_KEY in .env.local.",
      402: "Check your remaining credits.",
      403: "Check your account permissions.",
      429: "Wait before resuming.",
    }[response.status] || "Check the provider and try again.";
    throw new Error(`HTTP ${response.status}. ${hint}`);
  }
  const data = await response.json();
  const location = data?.location;
  if (Number(data?.year) !== year || Number(data?.month) !== month ||
      location?.tz !== source.timeZone ||
      !(Math.abs(location.lat - source.lat) < 0.01 && Math.abs(location.lon - source.lon) < 0.01) ||
      (location.month_system && location.month_system !== source.monthSystem)) {
    throw new Error("The API did not confirm the requested month and London settings.");
  }
  if (!Array.isArray(data.festivals)) throw new Error("Missing festivals array.");
  // Only keep fields used for this preview. Keep two events on one date separate.
  return data.festivals.map(event => ({
    date: event.date,
    name: (event.name_en || event.name || "").trim(),
    note: typeof event.note === "string" ? event.note.trim() : "",
  }));
}

function validate(rows, month) {
  const prefix = year + "-" + String(month).padStart(2, "0") + "-";
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("Empty month. Review before importing.");
  for (const row of rows) {
    if (typeof row.date !== "string" || !row.date.startsWith(prefix) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || +row.date.slice(-2) < 1 ||
        +row.date.slice(-2) > lastDay || typeof row.name !== "string" || !row.name.trim() ||
        typeof row.note !== "string") throw new Error("Unexpected date, name or note.");
  }
}

async function save(path, value) {
  await writeFile(path + ".tmp", JSON.stringify(value, null, 2) + "\n");
  await rename(path + ".tmp", path);
}

async function main() {
  if (!key || key === "your_key_here") throw new Error("Set LIFEASTRO_API_KEY in .env.local.");
  await mkdir(draft, { recursive: true });
  const entries = [];
  for (let month = 1; month <= 12; month++) {
    const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-GB", {
      month: "long", timeZone: source.timeZone,
    });
    const path = join(draft, month + ".json");
    const cached = !refresh && existsSync(path);
    try {
      const rows = cached ? JSON.parse(await readFile(path, "utf8")) : await fetchMonth(month);
      validate(rows, month);
      if (!cached) await save(path, rows);
      entries.push(...rows);
      console.log(`${label}: ${rows.length} entries (${cached ? "saved" : "API"})`);
    } catch (error) {
      throw new Error(`${label}: ${error.message} Annual file unchanged.`);
    }
  }
  entries.sort((a, b) => a.date.localeCompare(b.date));
  await mkdir(join(root, "data"), { recursive: true });
  await save(destination, { year, source, entries });
  console.log(`12/12 months · ${entries.length} entries on ${new Set(entries.map(e => e.date)).size} dates`);
  console.log("Ready: data/calendar-2027.json");
  const ganesh = entries.filter(e => /ganesha?\s+chaturthi/i.test(e.name));
  console.log("Ganesh Chaturthi (API only):", ganesh.map(e => e.date).join(", ") || "No name match");
}

main().catch(error => {
  console.error(key ? error.message.replaceAll(key, "[redacted]") : error.message);
  process.exitCode = 1;
});