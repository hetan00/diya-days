"use client";

import { useRef, useState } from "react";
import calendar from "../data/calendar-2027.json";
import { sampleObservances, type Observance } from "../data/observances";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthLabel = new Intl.DateTimeFormat("en-GB", {
  month: "long", year: "numeric", timeZone: calendar.source.timeZone,
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full", timeZone: calendar.source.timeZone,
});
const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", timeZone: calendar.source.timeZone,
});

// Dates are already London calendar days. Noon UTC avoids device time-zone shifts.
function asDate(day: string) {
  return new Date(`${day}T12:00:00Z`);
}

type Listing = {
  name: string;
  note: string;
  guide?: Observance["guide"];
  dates: Observance["dates"];
};

// Match only known guides. Keep every other name even without a written guide.
function guideKey(name: string) {
  return name.trim().toLowerCase().replace(/^ganesha chaturthi$/, "ganesh chaturthi");
}

function indexEntries(withSamples: boolean) {
  const days = new Map<string, Listing[]>();
  function add(day: string, listing: Listing) {
    const items = days.get(day) ?? [];
    if (!items.includes(listing)) items.push(listing);
    days.set(day, items);
  }

  const linked = new Set<Observance>();
  for (const row of calendar.entries) {
    const match = sampleObservances.find(item => guideKey(item.guide.name) === guideKey(row.name));
    const dates: Observance["dates"] = [{ date: row.date, source: calendar.source }];
    if (withSamples && match) {
      linked.add(match);
      dates.push(...match.dates);
    }
    const listing = { name: row.name, note: row.note, guide: match?.guide, dates };
    for (const { date } of dates) add(date, listing);
  }
  if (withSamples) {
    for (const sample of sampleObservances) {
      if (linked.has(sample)) continue;
      const listing = { ...sample, name: sample.guide.name, note: "" };
      for (const { date } of sample.dates) add(date, listing);
    }
  }
  return days;
}

const imported = indexEntries(false);
const comparison = indexEntries(true);
const initialDate = calendar.entries[0].date;

export default function Calendar2027() {
  const [selected, setSelected] = useState(initialDate);
  const [showSamples, setShowSamples] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const byDate = showSamples ? comparison : imported;
  const current = asDate(selected);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  const mondayOffset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const events = byDate.get(selected) ?? [];

  function moveMonth(step: number) {
    const start = new Date(Date.UTC(year, month + step, 1));
    const prefix = start.toISOString().slice(0, 7);
    const firstMarked = [...byDate.keys()].filter(day => day.startsWith(prefix)).sort()[0];
    setSelected(firstMarked ?? `${prefix}-01`);
  }

  function selectDay(date: string) {
    setSelected(date);
    if (window.matchMedia("(width < 48rem)").matches) {
      details.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className="grid overflow-hidden rounded-3xl border border-[#e9ded2] bg-white text-stone-900 md:grid-cols-[1.2fr_1fr] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100">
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

            const names = entries.map(({ name }) => name).join(", ");
            return (
              <button
                key={date}
                type="button"
                style={position}
                aria-label={`${fullDate.format(asDate(date))}, ${names}`}
                aria-pressed={date === selected}
                onClick={() => selectDay(date)}
                className="group grid h-11 cursor-pointer place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-amber-700"
              >
                <span className="relative grid aspect-square w-[calc(100%-4px)] max-w-11 place-items-center rounded-full bg-orange-100 pb-1 font-semibold text-orange-950 group-hover:bg-orange-200 group-aria-pressed:bg-[#a43e13] group-aria-pressed:text-white">
                  {day}
                  <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-current" />
                </span>
              </button>
            );
          })}
        </div>
        <div className="mx-2 mt-5 flex items-center gap-2 border-t border-stone-200 pt-4 text-sm text-stone-600 dark:border-stone-700 dark:text-stone-300">
          <span aria-hidden="true" className="size-2 rounded-full bg-orange-700 dark:bg-orange-300" />
          {calendar.source.label} · 2027
        </div>
        <label className="mx-2 mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-orange-800"
            checked={showSamples}
            onChange={event => {
              const enabled = event.target.checked;
              setShowSamples(enabled);
              if (!enabled && !imported.has(selected)) {
                const prefix = selected.slice(0, 7);
                setSelected(calendar.entries.find(row => row.date.startsWith(prefix))?.date ?? initialDate);
              }
            }}
          />
          Compare with sample dates
        </label>
      </div>

      <div ref={details} className="relative isolate scroll-mt-4 overflow-hidden bg-[#fff5e5] p-5 sm:p-7 dark:bg-[#30241c]">
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 -z-10 size-36 rounded-full border-4 border-double border-orange-800/15 bg-[repeating-conic-gradient(#c260141f_0deg_2deg,transparent_2deg_8deg)] ring-1 ring-orange-800/10 ring-offset-4 ring-offset-transparent"
        />
        <p aria-live="polite" aria-atomic="true" className="text-sm font-medium text-orange-900 dark:text-orange-200">
          {events.length ? fullDate.format(current) : monthLabel.format(current)}
          <span className="sr-only"> {events.map(({ name }) => name).join(", ")}</span>
        </p>

        {events.map(({ name, guide, dates, note }, index) => (
          <article key={selected + name + index} className="space-y-3 border-b border-orange-900/15 py-4 text-[0.9375rem] leading-relaxed last:border-0 dark:border-amber-100/20">
            <h3 className="break-words font-serif text-3xl leading-tight tracking-tight text-[#61240d] dark:text-amber-100">
              {name}
            </h3>
            {note && dates.some(item => item.source === calendar.source && item.date === selected) && (
              <p className="text-sm">LifeAstroAPI note · {note}</p>
            )}
            {guide && (
              <>
                <p>{guide.meaning}</p>
                <div>
                  <h4 className="font-semibold">How people observe it</h4>
                  <p className="mt-1">{guide.customs}</p>
                  <a href={guide.reading.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm underline underline-offset-4">
                    Read more at {guide.reading.label}
                  </a>
                </div>
              </>
            )}
            <div>
              {dates.length > 1 && <h4 className="mb-1 text-sm font-semibold">Dates by source</h4>}
              {dates.map(({ date, source }) => (
                <div key={source.url + date} className="flex items-center gap-2 text-sm">
                  {dates.length > 1 && (
                    <button
                      type="button"
                      aria-pressed={date === selected}
                      aria-label={`Show ${name} on ${fullDate.format(asDate(date))} from ${source.label}`}
                      className="my-0.5 min-h-11 min-w-16 shrink-0 cursor-pointer rounded-xl border border-orange-900/20 font-semibold hover:bg-orange-200 hover:text-stone-900 aria-pressed:bg-[#a43e13] aria-pressed:text-white dark:border-amber-200/40"
                      onClick={() => setSelected(date)}
                    >
                      {shortDate.format(asDate(date))}
                    </button>
                  )}
                  <a href={source.url} target="_blank" rel="noreferrer" className="py-2 underline decoration-orange-800/40 underline-offset-4 dark:decoration-amber-100/50">
                    {source === calendar.source ? "" : "Sample · "}{source.label}
                  </a>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
