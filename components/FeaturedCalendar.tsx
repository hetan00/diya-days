"use client";

import { useRef, useState } from "react";
import calendar from "../data/calendar-2027.json";
import { sampleObservances, type Observance } from "../data/observances";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const { timeZone } = calendar.source;
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone });
const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone });
const asDate = (date: string) => new Date(date + "T12:00:00Z");

type Listing = {
  name: string;
  note: string;
  guide?: Observance["guide"];
  dates: Observance["dates"];
};

// Diya Days editorial choices, in display order when two names share a day.
// This list never creates or moves a date. Use the exact English API name or an alias below.
const highlights = [
  "Diwali", "Holi", "Ganesh Chaturthi", "Makar Sankranti", "Maha Shivratri",
  "Krishna Janmashtami", "Raksha Bandhan", "Navratri begins", "Chaitra Navratri",
  "Dussehra", "Ram Navami", "Hanuman Jayanti", "Vasant Panchami", "Holika Dahan",
  "Mattu Pongal", "Pongal", "Lohri", "Onam", "Akshaya Tritiya", "Jagannath Rath Yatra",
  "Guru Purnima", "Nag Panchami", "Ganesh Visarjan", "Durga Ashtami", "Karwa Chauth",
  "Dhanteras", "Govardhan Puja", "Bhai Dooj", "Chhath Puja", "Gita Jayanti",
];

const aliases: Record<string, string> = {
  "makara sankranti": "makar sankranti",
  "ganesha chaturthi": "ganesh chaturthi",
  "maha shivaratri": "maha shivratri",
  "mahashivratri": "maha shivratri",
  "rama navami": "ram navami",
  "jagannath rathyatra": "jagannath rath yatra",
  "deepavali": "diwali",
};

function nameKey(value: string) {
  const key = value.trim().replace(/\s+/g, " ").toLowerCase();
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}

const priority = new Map(highlights.map((name, rank) => [nameKey(name), rank]));
function isFeatured(row: Listing) {
  return priority.has(nameKey(row.name));
}

// Short guides are reusable across years. No dates are inferred from the guide text.
const extraGuides: Observance["guide"][] = [
  {
    name: "Mattu Pongal",
    meaning: "During the Tamil harvest festival of Pongal, this day honours the cattle that help farmers work the land.",
    customs: "Some farming families wash and decorate their cattle to thank them for their part in the harvest.",
    reading: { label: "Pongal Singapore", url: "https://www.pongal.sg/" },
  },
  {
    name: "Makar Sankranti",
    meaning: "Makar Sankranti marks the Sun’s entry into Capricorn in the Hindu calendar. Many families celebrate the harvest.",
    customs: "In Maharashtra, some families share tilgul, sweets made with sesame and jaggery, as a reminder to speak kindly to one another.",
    reading: { label: "Maharashtra Tourism", url: "https://maharashtratourism.gov.in/festivals/makar-sankranti/" },
  },
];

function indexEntries(withSamples: boolean) {
  const days = new Map<string, Listing[]>();
  function add(listing: Listing) {
    for (const date of new Set(listing.dates.map(row => row.date))) {
      const items = days.get(date) ?? [];
      items.push(listing);
      days.set(date, items);
    }
  }

  const linked = new Set<Observance>();
  for (const row of calendar.entries) {
    const key = nameKey(row.name);
    const sample = sampleObservances.find(item => nameKey(item.guide.name) === key);
    const guide = sample?.guide ?? extraGuides.find(item => nameKey(item.name) === key);
    const dates: Observance["dates"] = [{ date: row.date, source: calendar.source }];
    if (withSamples && sample) {
      linked.add(sample);
      dates.push(...sample.dates);
    }
    add({ name: row.name, note: row.note, guide, dates });
  }
  if (withSamples) {
    for (const sample of sampleObservances) {
      if (!linked.has(sample)) add({ ...sample, name: sample.guide.name, note: "" });
    }
  }

  // Keep unlisted events in provider order and give them a neutral label.
  const rank = (row: Listing) => priority.get(nameKey(row.name)) ?? highlights.length;
  for (const items of days.values()) items.sort((a, b) => rank(a) - rank(b));
  return days;
}

const imported = indexEntries(false);
const comparison = indexEntries(true);
const highlightDates = [...imported.keys()].sort().filter(date => imported.get(date)?.some(isFeatured));

function firstInMonth(prefix: string) {
  return highlightDates.find(day => day.startsWith(prefix))
    ?? calendar.entries.find(row => row.date.startsWith(prefix))?.date
    ?? prefix + "-01";
}

function Sunburst() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 160" fill="none" stroke="currentColor"
      className="pointer-events-none absolute -right-14 -top-16 size-40 text-amber-100/25 sm:size-44">
      <circle cx="80" cy="80" r="18" />
      <circle cx="80" cy="80" r="64" />
      <circle cx="80" cy="80" r="68" />
      {Array.from({ length: 20 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 18} 80 80)`}>
          <path d="M80 62 Q64 43 80 19 Q96 43 80 62Z M80 54V28" />
          <circle cx="80" cy="7" r="1.8" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

export default function FeaturedCalendar() {
  const [selected, setSelected] = useState(() => firstInMonth("2027-01"));
  const [choice, setChoice] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const byDate = showSamples ? comparison : imported;
  const current = asDate(selected);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const prefix = selected.slice(0, 7);
  const mondayOffset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const events = byDate.get(selected) ?? [];
  const active = events[choice] ?? events[0];
  const others = events.map((item, index) => ({ item, index })).filter(row => row.item !== active);
  const strip = highlightDates.filter(day => day >= prefix).slice(0, 6);

  function selectDay(date: string, scroll = true, name?: string) {
    const index = name ? byDate.get(date)?.findIndex(item => item.name === name) : 0;
    setExpanded(false);
    setSelected(date);
    setChoice(Math.max(index ?? 0, 0));
    if (scroll && window.matchMedia("(max-width: 767px)").matches) {
      details.current?.scrollIntoView({ block: "start" });
    }
  }

  function moveMonth(step: number) {
    const start = new Date(Date.UTC(year, month + step, 1));
    selectDay(firstInMonth(start.toISOString().slice(0, 7)), false);
  }

  function showEvent(index: number) {
    setChoice(index);
    if (window.matchMedia("(max-width: 767px)").matches) {
      details.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid overflow-hidden rounded-3xl border border-[#e9ded2] bg-white text-stone-900 md:grid-cols-[1.15fr_1fr] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100">
        <div className="flex flex-col self-start px-2 py-5 sm:p-7">
          <div className="flex items-center justify-between gap-1 px-2">
            <h2 aria-live="polite" className="font-serif text-xl tracking-tight min-[360px]:text-2xl sm:text-3xl">
              {monthLabel.format(current)}
            </h2>
            <div className="flex gap-1">
              {[-1, 1].map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-label={step === -1 ? "Previous month" : "Next month"}
                  disabled={month + step < 0 || month + step > 11}
                  onClick={() => moveMonth(step)}
                  className="disabled:cursor-default disabled:opacity-30 grid size-11 cursor-pointer place-items-center rounded-full border border-stone-200 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-700 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <span
                    aria-hidden="true"
                    className={`size-2.5 border-t-2 border-r-2 ${step === -1 ? "-rotate-[135deg]" : "rotate-45"}`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 text-center text-xs font-medium text-stone-500 dark:text-stone-400">
            {weekdays.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="mt-3 grid grow grid-cols-7 auto-rows-fr items-center gap-y-1 tabular-nums sm:gap-y-2">
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1;
              const date = `${selected.slice(0, 7)}-${String(day).padStart(2, "0")}`;
              const entries = byDate.get(date);
              const position = day === 1 ? { gridColumnStart: mondayOffset + 1 } : undefined;

              if (!entries) {
                return (
                  <span key={date} style={position} className="grid h-11 place-items-center text-stone-600 dark:text-stone-300">
                    {day}
                  </span>
                );
              }

              const featured = entries.some(isFeatured);
              const names = entries[0].name + (entries.length > 1 ? `, plus ${entries.length - 1} more` : "");
              return (
                <button
                  key={date}
                  type="button"
                  style={position}
                  aria-label={`${fullDate.format(asDate(date))}, ${featured ? "Featured: " : ""}${names}`}
                  aria-pressed={date === selected}
                  onClick={() => selectDay(date)}
                  className="group grid h-11 cursor-pointer place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-amber-700"
                >
                  <span className={`relative grid aspect-square w-[calc(100%-4px)] max-w-11 place-items-center rounded-full pb-1 font-medium transition-colors
                    ${date === selected
                      ? "bg-[#a73916] text-white"
                      : featured
                        ? "bg-amber-200 font-bold text-amber-950 group-hover:bg-amber-300 dark:bg-amber-300"
                        : "text-stone-800 group-hover:bg-orange-100 dark:text-stone-200 dark:group-hover:bg-stone-700"}`}>
                    {day}
                    <span aria-hidden="true" className={`absolute bottom-[13%] ${featured ? "size-1.5 rotate-45" : "size-1 rounded-full"}
                      ${date === selected ? "bg-white" : "bg-orange-800 dark:bg-orange-500"}`} />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mx-2 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200 pt-4 text-sm text-stone-700 dark:border-stone-700 dark:text-stone-300">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-amber-200">
                <span className="size-1.5 rotate-45 bg-orange-800" />
              </span>
              Featured
            </span>
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-orange-800 dark:bg-orange-500" />
              Other observances
            </span>
          </div>
          <label className="mx-2 mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
            <input
              type="checkbox"
              className="size-4 accent-orange-800"
              checked={showSamples}
              onChange={event => {
                const checked = event.target.checked;
                setShowSamples(checked);
                setExpanded(false);
                setChoice(0);
                if (!checked && !imported.has(selected)) setSelected(firstInMonth(prefix));
              }}
            />
            Compare with sample dates
          </label>
        </div>

        <div ref={details} className="min-w-0 scroll-mt-4 bg-[#fff7eb] p-4 sm:p-6 dark:bg-[#30241c]">
          <p aria-live="polite" aria-atomic="true" className="mb-3 px-1 text-sm font-semibold text-orange-950 dark:text-orange-100">
            {fullDate.format(current)}
            <span className="sr-only"> {active?.name}. {events.length} listed.</span>
          </p>
          {active && (
            <article key={selected + choice} className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#ab3b18] to-[#802410] p-5 text-white sm:p-6">
              <Sunburst />
              <p className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-amber-100">
                <span aria-hidden="true">✦</span>
                {choice === 0 && isFeatured(active) ? "Featured" : "On this day"}
              </p>
              <h3 className="relative mt-3 break-words font-serif text-[1.9rem] leading-[1.12] tracking-tight sm:text-4xl">{active.name}</h3>
              {active.guide && (
                <div className="mt-3 text-[0.9375rem] leading-relaxed text-orange-50">
                  <p>{active.guide.meaning}</p>
                  <details className="mt-3">
                    <summary className="cursor-pointer py-1 font-semibold text-white">How people observe it</summary>
                    <p className="mt-1">{active.guide.customs}</p>
                    <a className="mt-2 inline-block text-sm underline underline-offset-4" href={active.guide.reading.url} target="_blank" rel="noreferrer">
                      Read more at {active.guide.reading.label}
                    </a>
                  </details>
                </div>
              )}
              {active.note && active.dates.some(item => item.source === calendar.source && item.date === selected) && (
                <p className="mt-3 break-words text-sm text-orange-50">{active.note}</p>
              )}
              <div className="mt-4 border-t border-white/25 pt-3 text-sm text-orange-50">
                {active.dates.length > 1 && <h4 className="mb-2 font-semibold">Dates by source</h4>}
                {active.dates.map(({ date, source }) => (
                  <div key={source.url + date} className="flex items-center gap-2">
                    {active.dates.length > 1 && (
                      <button
                        type="button"
                        aria-pressed={date === selected}
                        aria-label={`Show ${active.name} on ${fullDate.format(asDate(date))} from ${source.label}`}
                        className="my-1 min-h-11 min-w-16 shrink-0 cursor-pointer rounded-xl border border-white/50 font-semibold hover:bg-white/20 aria-pressed:bg-orange-50 aria-pressed:text-orange-950"
                        onClick={() => selectDay(date, false, active.name)}
                      >
                        {shortDate.format(asDate(date))}
                      </button>
                    )}
                    <a href={source.url} target="_blank" rel="noreferrer" className="py-1 underline decoration-orange-100/60 underline-offset-4">
                      {source === calendar.source ? "" : "Sample · "}{source.label}
                    </a>
                  </div>
                ))}
              </div>
            </article>
          )}

          {events.length > 1 && (
            <div className="mt-5 px-1">
              <h4 className="mb-1 text-sm font-semibold text-orange-950 dark:text-amber-100">
                Also on this day ({events.length - 1})
              </h4>
              <div className="divide-y divide-orange-900/15 dark:divide-orange-100/20">
                {(expanded ? others : others.slice(0, 3)).map(({ item, index }) => (
                  <button key={item.name + index} type="button" onClick={() => showEvent(index)}
                    className="group flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 py-2 text-left text-[0.9375rem] hover:text-orange-800 focus-visible:outline-2 dark:hover:text-orange-200">
                    <span className="min-w-0 break-words">
                      {item.name}
                      {index === 0 && isFeatured(item) && <span className="ml-2 text-xs font-medium text-orange-800 dark:text-amber-300">Featured</span>}
                    </span>
                    <span aria-hidden="true" className="mr-1 size-2 shrink-0 rotate-45 border-t-2 border-r-2 border-orange-900/60 dark:border-orange-100/60" />
                  </button>
                ))}
              </div>
              {others.length > 3 && (
                <button type="button" aria-expanded={expanded}
                  onClick={() => setExpanded(value => !value)}
                  className="min-h-11 cursor-pointer text-sm font-semibold text-orange-900 underline underline-offset-4 dark:text-amber-200">
                  {expanded ? "Show fewer" : `Show ${others.length - 3} more`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {strip.length > 0 && (
        <section aria-label="Festival highlights">
          <h2 className="mb-3 text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">Festival highlights</h2>
          <div className="flex snap-x overflow-x-auto rounded-2xl border border-stone-200 bg-white text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-white">
            {strip.map(date => {
              const lead = imported.get(date)![0];
              const chosen = selected === date && active?.name === lead.name;
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    selectDay(date, false, lead.name);
                    details.current?.scrollIntoView({ block: "nearest" });
                  }}
                  className="flex min-w-36 flex-1 snap-start cursor-pointer flex-col gap-3 border-r border-stone-200 p-4 text-left last:border-r-0 hover:bg-orange-50 focus-visible:-outline-offset-4 aria-pressed:bg-[#a73916] aria-pressed:text-white lg:min-w-0 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <span className="text-xs font-bold uppercase tracking-wide">{shortDate.format(asDate(date))}</span>
                  <span className="w-full break-words text-sm font-semibold leading-snug">{lead.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
