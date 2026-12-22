import Link from "next/link";
import FestivalCalendar from "../components/FeaturedCalendar";

export default function Home() {
  return (
    <>
      <header className="border-b border-amber-200 bg-amber-50 dark:border-stone-800 dark:bg-stone-950">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight text-amber-950 dark:text-amber-100"
          >
            Diya Days
          </Link>

          <Link
            href="/sign-in"
            className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-amber-900 px-5 text-sm font-semibold text-white hover:bg-amber-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700 dark:bg-amber-200 dark:text-stone-950 dark:hover:bg-amber-100"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <h1
          id="calendar-heading"
          className="text-3xl font-bold tracking-tight sm:text-5xl"
        >
          Hindu festival calendar
        </h1>

        <p className="mt-3 text-base text-stone-600 sm:text-lg dark:text-stone-300">
          Know the days. Know the stories.
        </p>

        <section aria-labelledby="calendar-heading" className="mt-8">
          <FestivalCalendar />
      </section>
      </main>
    </>
  );
}