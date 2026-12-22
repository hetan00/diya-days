// Run from the project root with node --env-file=.env.local scripts/check-calendar.mjs
// One request. This checks the provider without writing to the app or a database.
const key = process.env.LIFEASTRO_API_KEY?.trim();
if (!key || key === "your_key_here") {
  console.error("Add LIFEASTRO_API_KEY to .env.local first.");
  process.exit(1);
}

// Match LifeAstroAPI's published London example, changing the month to September.
// https://lifeastroapi.com/hindu-calendar/london/2027/
const url = new URL("https://api.lifeastroapi.com/v1/festivals/month");
url.search = new URLSearchParams({
  year: "2027", month: "9", lat: "51.5074", lon: "-0.1278",
  tz: "Europe/London", month_system: "amanta", locale: "en",
}).toString();

try {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (!response.ok) {
    const hint = {
      401: "Check your API key.", 403: "Check your API access.",
      402: "Check your credit balance.", 429: "Wait before trying again.",
    }[response.status] ?? "Check the provider's status and request parameters.";
    throw new Error(`LifeAstroAPI returned HTTP ${response.status}. ${hint}`);
  }

  const { year, month, location, festivals } = await response.json();
  if (year !== 2027 || month !== 9 || location?.tz !== "Europe/London" ||
      !(Math.abs(location.lat - 51.5074) < 0.01 && Math.abs(location.lon + 0.1278) < 0.01)) {
    throw new Error("The response did not confirm London, Europe/London and September 2027.");
  }
  if (!Array.isArray(festivals) || !festivals.length) {
    throw new Error("No festival list returned. Check the provider's response format.");
  }

  const rows = festivals.map((event) => {
    const name = event?.name_en || event?.name;
    if (typeof name !== "string" || !name.trim() ||
        !/^2027-09-(0[1-9]|[12]\d|30)$/.test(event?.date)) {
      throw new Error("An entry has a missing name or unexpected date. Review before importing.");
    }
    return { date: event.date, name, type: event.type ?? "—", note: event.note ?? "" };
  });

  console.log(`LifeAstroAPI · London · ${location.tz} · September 2027 · ${rows.length} entries`);
  console.table(rows);
  // Compare with the published London Chaturthi list. Never fill in a missing date.
  // https://lifeastroapi.com/hindu-calendar/london/2027/sankashti-chaturthi/
  const dates = rows.filter(row => /ganesh[a]?\s+chaturthi/i.test(row.name)).map(row => row.date);
  if (dates.length === 1 && dates[0] === "2027-09-03") {
    console.log("Ganesh Chaturthi matches the published London Chaturthi list (3 September).");
  } else {
    console.warn("Review Ganesh Chaturthi. API returned:", dates.join(", ") || "no name match");
    console.warn("LifeAstroAPI's London Chaturthi list shows 3 September 2027.");
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message.replaceAll(key, "[redacted]"));
  process.exitCode = 1;
}
