"use client";

import { useEffect, useState } from "react";
import { FiArrowRight, FiBell, FiCalendar, FiCheckCircle, FiStar, FiX } from "react-icons/fi";
import { supabase } from "../lib/supabase/client";

type Notice = {
  id: string;
  title: string;
  description: string | null;
  notice_date: string | null;
  image_url: string | null;
  important: boolean;
  published: boolean;
  created_at: string;
};

export default function NoticeBoard() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let active = true;
    async function loadNotices() {
      try {
        const { data, error } = await supabase
          .from("notices")
          .select("id, title, description, notice_date, image_url, important, published, created_at")
          .eq("published", true)
          .order("important", { ascending: false })
          .order("notice_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(5);

        if (!active) return;
        if (error) {
          setNotices([]);
          return;
        }
        setNotices((data || []) as Notice[]);
      } catch {
        if (active) setNotices([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadNotices();
    return () => {
      active = false;
    };
  }, []);

  function formatDate(date: string | null) {
    if (!date) return "No date";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const latestImportantNotice = notices.find((notice) => notice.important) || notices[0] || null;

  return (
    <>
      <section id="notices" className="overflow-hidden bg-white py-14 sm:py-20 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* HEADING */}
          <div className="text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
              <FiBell /> Latest Updates
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Notice Board
            </h2>
            <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
              Stay updated with admissions, parent meetings, examination schedules, programmes, and important announcements.
            </p>
          </div>

          {/* MAIN AREA */}
          <div className="mt-10 grid w-full min-w-0 gap-6 sm:mt-12 lg:grid-cols-2 lg:gap-8">
            {/* LEFT: LATEST NOTICES */}
            <div className="min-w-0 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 p-5 text-white shadow-xl sm:p-7">
              <div className="flex min-w-0 items-center justify-between gap-3">
                <h3 className="min-w-0 text-xl font-extrabold sm:text-2xl">Latest Notices</h3>
                <span className="shrink-0 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-amber-200">
                  2026–27
                </span>
              </div>

              {loading ? (
                <div className="mt-6 rounded-2xl bg-white/10 p-8 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
                  <p className="mt-3 text-sm text-emerald-100">Loading notices...</p>
                </div>
              ) : notices.length === 0 ? (
                <div className="mt-6 rounded-2xl bg-white/10 p-8 text-center">
                  <FiBell className="mx-auto text-3xl text-amber-300" />
                  <p className="mt-3 font-bold">No notices published yet.</p>
                  <p className="mt-1 text-sm text-emerald-100">Please check back soon for updates.</p>
                </div>
              ) : (
                <div className="mt-6 space-y-3.5">
                  {notices.map((notice, index) => (
                    <button
                      key={notice.id}
                      type="button"
                      onClick={() => setSelectedNotice(notice)}
                      className="group block w-full min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-white/10 text-left backdrop-blur-sm transition duration-300 hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/70"
                    >
                      {notice.image_url && (
                        <div className="w-full overflow-hidden bg-black/20">
                          <img
                            src={notice.image_url}
                            alt={notice.title}
                            loading="lazy"
                            className="h-40 w-full object-cover transition duration-500 group-hover:scale-[1.02] sm:h-44"
                          />
                        </div>
                      )}

                      <div className="min-w-0 p-4">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-emerald-800">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            {notice.important && (
                              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-red-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <FiStar className="text-[10px]" /> Important
                              </span>
                            )}
                            <h4 className="break-words text-base font-bold leading-6">{notice.title}</h4>
                            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                              <FiCalendar /> {formatDate(notice.notice_date)}
                            </p>
                            <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-amber-200">
                              Read full notice <FiArrowRight />
                            </p>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: FEATURED ANNOUNCEMENT */}
            <div className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-[#fcfcf9] p-5 shadow-sm sm:p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-2xl text-emerald-800">
                <FiBell />
              </div>

              <h3 className="mt-5 break-words text-2xl font-extrabold text-slate-900">
                Important Announcement
              </h3>
              <div className="mt-3 h-1 w-14 rounded-full bg-amber-500" />

              {latestImportantNotice ? (
                <>
                  {latestImportantNotice.image_url && (
                    <div className="mt-5 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <img
                        src={latestImportantNotice.image_url}
                        alt={latestImportantNotice.title}
                        className="h-52 w-full object-cover sm:h-60"
                      />
                    </div>
                  )}

                  <h4 className="mt-5 break-words text-xl font-extrabold text-slate-900">
                    {latestImportantNotice.title}
                  </h4>

                  <div className="mt-4 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <p className="break-words whitespace-pre-wrap text-sm leading-7 text-slate-600 sm:text-base">
                      {latestImportantNotice.description ||
                        "Please check this section regularly for the latest updates from the madrasa administration."}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-sm font-bold text-slate-700">
                    <FiCalendar className="text-emerald-700" />
                    <span>{formatDate(latestImportantNotice.notice_date)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedNotice(latestImportantNotice)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-6 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700"
                  >
                    Read Full Notice <FiArrowRight />
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-5 break-words text-sm leading-7 text-slate-600 sm:text-base">
                    Welcome to the official website of Madrasa Majmaul Bahrain Bijol. All admission updates, examination schedules, holidays, events, and important announcements are published here.
                  </p>
                  <div className="mt-6 rounded-2xl border border-emerald-100 bg-white p-5">
                    <p className="text-sm font-bold leading-6 text-slate-800">
                      Please check this section regularly for updates from the madrasa administration.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MODAL */}
      {selectedNotice && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div className="min-w-0 pr-4">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                  Notice Details
                </p>
                <h3 className="mt-1 break-words text-lg font-extrabold text-slate-900 sm:text-xl">
                  {selectedNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-bold text-slate-700 transition hover:bg-slate-200"
                aria-label="Close notice"
              >
                <FiX />
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto overflow-x-hidden">
              {selectedNotice.image_url && (
                <div className="w-full bg-slate-100">
                  <img
                    src={selectedNotice.image_url}
                    alt={selectedNotice.title}
                    className="max-h-[420px] w-full object-contain"
                  />
                </div>
              )}

              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedNotice.important && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                      <FiStar /> Important
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <FiCheckCircle /> Published
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    <FiCalendar /> {formatDate(selectedNotice.notice_date)}
                  </span>
                </div>

                <h2 className="mt-4 break-words text-2xl font-extrabold leading-tight text-slate-900">
                  {selectedNotice.title}
                </h2>
                <div className="mt-3 h-1 w-16 rounded-full bg-emerald-700" />
                <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <p className="break-words whitespace-pre-wrap text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
                    {selectedNotice.description || "No additional details available for this notice."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
