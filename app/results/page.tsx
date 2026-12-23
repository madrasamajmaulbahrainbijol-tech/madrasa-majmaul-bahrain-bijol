import Link from "next/link";
import { FiAward, FiBell, FiCalendar, FiCheckCircle, FiSearch, FiStar, FiUser } from "react-icons/fi";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import NoticeShareActions from "../components/NoticeShareActions";
import { publicSupabase } from "../lib/supabase/public";
import { formatNoticeDateLabel } from "@/lib/share-helpers";

export const dynamic = "force-dynamic";

type Topper = {
  id: string;
  student_name: string;
  rank: string;
  description: string | null;
  photo_url: string | null;
  exam_name: string | null;
  exam_date: string | null;
  course: string | null;
};

type Notice = {
  id: string;
  title: string;
  description: string | null;
  notice_date: string | null;
  image_url: string | null;
  important: boolean;
};

export default async function ResultsPage() {
  const [toppersRes, noticesRes] = await Promise.all([
    publicSupabase
      .from("toppers")
      .select("id,student_name,rank,description,photo_url,exam_name,exam_date,course")
      .eq("active", true)
      .order("created_at", { ascending: false }),
    publicSupabase
      .from("notices")
      .select("id,title,description,notice_date,image_url,important")
      .eq("published", true)
      .order("important", { ascending: false })
      .order("notice_date", { ascending: false })
      .limit(8),
  ]);

  const toppers = (toppersRes.data || []) as Topper[];
  const notices = (noticesRes.data || []) as Notice[];

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[#F6F8F6] text-slate-900">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-14 text-white sm:px-6 sm:py-20">
          <div className="d2-geo-grid pointer-events-none absolute inset-0" />
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[620px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.18) 50%, transparent 75%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-amber-300">
              <FiAward /> Academic Results &amp; Honours
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">
              Student Results &amp;{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
                Exam Circulars
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-emerald-100/85 sm:text-base">
              View announced Madrasa honours, check official examination notices, or sign in to download your personal marksheet and attendance record.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-6 py-3 text-sm font-extrabold text-emerald-950 shadow-lg hover:brightness-105"
              >
                <FiUser /> Student Marksheet Login
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-sm hover:bg-white hover:text-emerald-950"
              >
                <FiSearch /> Track Admission Status
              </Link>
            </div>
          </div>
        </section>

        {/* STUDENT MARKSHEET & PORTAL GUIDE */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Personal Examination Record
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                Download Your Official Marksheet
              </h2>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                Approved students can log in securely using their Student ID (e.g. <b>MMBB...</b>) to view subject-wise marks, percentages, attendance summary, and fee receipts.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 sm:text-sm"
              >
                <FiCheckCircle /> Open Student Portal
              </Link>
            </div>

            <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                Admission Verification
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                Check New Admission Status
              </h2>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                Applied for Session 2026–27? Enter your Application Number and registered mobile number on the Portal page to check approval status and receive login credentials.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#041D15] px-5 py-2.5 text-xs font-extrabold text-amber-300 hover:opacity-95 sm:text-sm"
                >
                  <FiSearch /> Check Status
                </Link>
                <Link
                  href="/admission"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 sm:text-sm"
                >
                  Apply Now
                </Link>
              </div>
            </div>
          </div>

          {/* PUBLISHED TOPPERS */}
          <div className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                  <FiAward /> Roll of Honour
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Our Shining Toppers</h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {toppers.length ? `${toppers.length} published merit holders` : "Updated after annual exams"}
              </span>
            </div>

            {toppers.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <FiAward className="mx-auto text-3xl text-amber-500" />
                <p className="mt-2 text-sm font-bold text-slate-800">
                  Merit list will appear here once published by the Madrasa examination board.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Enrolled students can still check their individual term results in the Student Portal.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
                {toppers.map((tp) => (
                  <article
                    key={tp.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="relative h-32 w-full overflow-hidden bg-emerald-950 sm:h-40">
                      {tp.photo_url ? (
                        <img
                          src={tp.photo_url}
                          alt={tp.student_name}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-4xl text-amber-300">
                          <FiAward />
                        </div>
                      )}
                      <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-emerald-950 shadow">
                        Rank {tp.rank}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="text-sm font-extrabold text-slate-900">{tp.student_name}</h3>
                      {tp.course && (
                        <p className="mt-0.5 text-xs font-bold text-emerald-700">{tp.course}</p>
                      )}
                      {tp.exam_name && (
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">{tp.exam_name}</p>
                      )}
                      {tp.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">{tp.description}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* PUBLISHED CIRCULARS WITH 1-CLICK WHATSAPP SHARE */}
          <div className="mt-12">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                <FiBell /> Official Circulars &amp; Announcements
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                Exam &amp; Madrasa Notices
              </h2>
            </div>

            {notices.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No published notices right now.
              </div>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {notices.map((n) => (
                  <article
                    key={n.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex gap-3.5">
                      {n.image_url && (
                        <img
                          src={n.image_url}
                          alt={n.title}
                          className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                            <FiCalendar /> {formatNoticeDateLabel(n.notice_date)}
                          </span>
                          {n.important && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                              <FiStar /> Important
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
                          {n.title}
                        </h3>
                        {n.description && (
                          <p className="mt-1.5 whitespace-pre-line text-xs leading-5 text-slate-600 sm:text-sm">
                            {n.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="border-t border-slate-100 pt-3">
                      <NoticeShareActions notice={n} compact />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
