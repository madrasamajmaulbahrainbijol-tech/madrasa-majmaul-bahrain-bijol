"use client";

import { useMemo, useState } from "react";
import { FiAward, FiCalendar } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { buildWhatsAppShareUrl } from "@/lib/share-helpers";

export type TopperItem = {
  id: string;
  student_name: string;
  rank: string;
  description: string | null;
  photo_url: string | null;
  exam_name: string | null;
  exam_date: string | null;
  course: string | null;
};

function getRankTier(rankRaw: string): 1 | 2 | 3 | 0 {
  const clean = (rankRaw || "").trim().toLowerCase();
  if (clean === "1" || clean === "1st" || clean.startsWith("1st ") || clean === "first") return 1;
  if (clean === "2" || clean === "2nd" || clean.startsWith("2nd ") || clean === "second") return 2;
  if (clean === "3" || clean === "3rd" || clean.startsWith("3rd ") || clean === "third") return 3;
  return 0;
}

function fmtDate(d: string | null) {
  if (!d) return "";
  const parsed = new Date(`${d.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? ""
    : parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ToppersShowcase({ toppers }: { toppers: TopperItem[] }) {
  const [selectedFilter, setSelectedFilter] = useState("All");

  const filters = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const tp of toppers) {
      if (tp.exam_name?.trim()) set.add(tp.exam_name.trim());
      else if (tp.course?.trim()) set.add(tp.course.trim());
    }
    return Array.from(set);
  }, [toppers]);

  const filteredToppers = useMemo(() => {
    if (selectedFilter === "All") return toppers;
    return toppers.filter(
      (tp) =>
        tp.exam_name?.trim() === selectedFilter || tp.course?.trim() === selectedFilter
    );
  }, [toppers, selectedFilter]);

  return (
    <section aria-labelledby="toppers-heading" className="mt-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
            <FiAward /> Roll of Honour
          </p>
          <h2 id="toppers-heading" className="mt-1 text-2xl font-extrabold text-slate-900">
            Our Shining Toppers
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Celebrating merit holders across Hifz, Alimiyat &amp; Modern academic examinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filters.length > 2 ? (
            filters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                  selectedFilter === f
                    ? "bg-emerald-800 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                }`}
              >
                {f}
              </button>
            ))
          ) : (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
              {toppers.length ? `${toppers.length} Merit Holders` : "Examination Honours"}
            </span>
          )}
        </div>
      </div>

      {toppers.length === 0 ? (
        <div className="mt-4 grid gap-4 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:grid-cols-[220px_1fr] sm:items-center">
          <img
            src="/annual-program.jpg"
            alt="Annual Honours Ceremony"
            className="h-36 w-full rounded-2xl object-cover"
          />
          <div>
            <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-900">
              Roll of Honour · Upcoming Session
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-slate-900">
              Merit List &amp; Toppers Showcase
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
              Jaise hi examination board toppers publish karega, unke rank badges, photos aur achievements yahan spotlight me dikhenge. Abhi enrolled students upar{" "}
              <b>Check Your Exam Result Online</b> se apna marksheet dekh sakte hain.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {filteredToppers.map((tp) => {
            const tier = getRankTier(tp.rank);
            const badgeStyle =
              tier === 1
                ? "bg-gradient-to-r from-amber-400 to-yellow-300 text-emerald-950 ring-2 ring-white/80"
                : tier === 2
                  ? "bg-slate-200 text-slate-900 ring-1 ring-white"
                  : tier === 3
                    ? "bg-amber-700 text-amber-50 ring-1 ring-white/80"
                    : "bg-emerald-800 text-white";

            const cardRing =
              tier === 1
                ? "border-amber-300 ring-2 ring-amber-200/70 shadow-md"
                : "border-slate-200 shadow-sm";

            const waTopperHref = buildWhatsAppShareUrl(
              `*Congratulations!* 🎉\n\n*${tp.student_name}* achieved *Rank ${tp.rank}*${
                tp.exam_name ? ` in *${tp.exam_name}*` : ""
              }${tp.course ? ` (${tp.course})` : ""} at *Madrasa Majmaul Bahrain Bijol*.\n\nView Results & Toppers: https://madrasa-majmaul-bahrain-bijol.vercel.app/results`
            );

            return (
              <article
                key={tp.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-0.5 hover:shadow-lg ${cardRing}`}
              >
                <div className="relative h-36 w-full overflow-hidden bg-emerald-950 sm:h-44">
                  <img
                    src={tp.photo_url || "/students.jpg"}
                    alt={tp.student_name}
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-black shadow ${badgeStyle}`}
                  >
                    Rank {tp.rank}
                  </span>
                  {tp.course && (
                    <span className="absolute bottom-2 left-2.5 max-w-[85%] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-emerald-950 shadow-xs">
                      {tp.course}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <h3 className="line-clamp-1 text-sm font-extrabold text-slate-900 sm:text-base">
                    {tp.student_name}
                  </h3>
                  {tp.exam_name && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-bold text-emerald-700">
                      {tp.exam_name}
                    </p>
                  )}
                  {tp.exam_date && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                      <FiCalendar /> {fmtDate(tp.exam_date)}
                    </p>
                  )}
                  {tp.description && (
                    <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-4 text-slate-600">
                      {tp.description}
                    </p>
                  )}
                  <div className="mt-3 border-t border-slate-100 pt-2.5">
                    <a
                      href={waTopperHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-50 px-2.5 py-1.5 text-[11px] font-extrabold text-green-700 transition hover:bg-green-600 hover:text-white"
                    >
                      <FaWhatsapp className="text-sm" /> Share Honour
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
