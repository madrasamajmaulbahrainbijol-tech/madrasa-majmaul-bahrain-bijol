import Link from "next/link";
import { FiAward, FiBell, FiBookOpen, FiCalendar, FiCheckCircle, FiSearch, FiStar } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import NoticeShareActions from "../components/NoticeShareActions";
import PublicResultChecker, { CatalogExam } from "../components/PublicResultChecker";
import ToppersShowcase, { TopperItem } from "../components/ToppersShowcase";
import { publicSupabase } from "../lib/supabase/public";
import { formatNoticeDateLabel, MADRASA_OFFICE_WHATSAPP } from "@/lib/share-helpers";
import { resolveNoticeImage } from "@/lib/media-fallbacks";

export const dynamic = "force-dynamic";

type Notice = {
  id: string;
  title: string;
  description: string | null;
  notice_date: string | null;
  image_url: string | null;
  important: boolean;
};

const GRADING_SCALE = [
  { grade: "A+", range: "90 – 100%", label: "Distinction", style: "bg-emerald-100 text-emerald-900" },
  { grade: "A", range: "80 – 89%", label: "Excellent", style: "bg-emerald-50 text-emerald-800" },
  { grade: "B+", range: "70 – 79%", label: "Very Good", style: "bg-teal-50 text-teal-800" },
  { grade: "B", range: "60 – 69%", label: "1st Division", style: "bg-amber-50 text-amber-900" },
  { grade: "C", range: "50 – 59%", label: "2nd Division", style: "bg-slate-100 text-slate-800" },
  { grade: "D", range: "40 – 49%", label: "Pass / 3rd Div", style: "bg-slate-100 text-slate-700" },
  { grade: "F", range: "Below 40%", label: "Needs Study", style: "bg-rose-50 text-rose-800" },
];

export default async function ResultsPage() {
  const [catalogRes, toppersRes, noticesRes] = await Promise.all([
    publicSupabase.rpc("get_published_exam_catalog"),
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

  const examCatalog = Array.isArray(catalogRes.data) ? (catalogRes.data as CatalogExam[]) : [];
  const toppers = (toppersRes.data || []) as TopperItem[];
  const notices = (noticesRes.data || []) as Notice[];

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[#F6F8F6] text-slate-900">
        {/* COMPACT EXECUTIVE HERO — WITH URDU TITLE & QUICK STATS */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-7 text-white sm:px-6 sm:py-9">
          <div className="d2-geo-grid pointer-events-none absolute inset-0" />
          <div className="relative z-10 mx-auto max-w-7xl">
            <p
              className="font-arabic mb-2 text-center text-2xl font-bold text-amber-300 sm:text-left sm:text-3xl"
              dir="rtl"
            >
              مدرسہ مجمع البحرین بیجول
            </p>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300">
                  <FiAward /> Academic Results &amp; Honours
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold leading-tight sm:text-4xl">
                  Student Results &amp;{" "}
                  <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
                    Official Marksheets
                  </span>
                </h1>
                <p className="mt-1.5 max-w-2xl text-xs leading-6 text-emerald-100/85 sm:text-sm">
                  Published exams dekhein, Student ID / Application Number aur Date of Birth enter karke exam select karein, toppers dekhein aur PDF marksheet download karein.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-emerald-950 shadow-sm hover:brightness-105 sm:text-sm"
                >
                  <FiCheckCircle /> Student Portal
                </Link>
                <a
                  href={`https://wa.me/${MADRASA_OFFICE_WHATSAPP}?text=${encodeURIComponent(
                    "Assalamu Alaikum, I need help checking an exam result on Madrasa Majmaul Bahrain Bijol portal."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-green-600 hover:border-green-500 sm:text-sm"
                >
                  <FaWhatsapp /> Exam Helpdesk
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ABOVE THE FOLD: INTERACTIVE RESULT PORTAL + PUBLISHED EXAMS CATALOG */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <PublicResultChecker examCatalog={examCatalog} />

          {/* SHINING TOPPERS SHOWCASE (PROMINENT WITH FILTER + SHARE) */}
          <ToppersShowcase toppers={toppers} />

          {/* OFFICIAL GRADING SCALE & MARKSHEET RULES */}
          <section className="mt-8 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-emerald-700">
                  <FiBookOpen /> Evaluation Guide
                </p>
                <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                  Official Grading Scale &amp; Result Rules
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
                AB = Absent (Marked Incomplete, Not Fail)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {GRADING_SCALE.map((g) => (
                <div
                  key={g.grade}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-center"
                >
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-black ${g.style}`}
                  >
                    {g.grade}
                  </span>
                  <p className="mt-1.5 text-xs font-extrabold text-slate-900">{g.range}</p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-500">{g.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* QUICK ACCESS CARDS */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-4 rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm sm:p-5">
              <img
                src="/students.jpg"
                alt="Student Portal Marksheets"
                className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Full Student Account
                </p>
                <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
                  Attendance, Fees &amp; Digital ID Card
                </h2>
                <Link
                  href="/login"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 hover:underline"
                >
                  Open Student Login <FiCheckCircle />
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm sm:p-5">
              <img
                src="/images/hostel-campus.jpg"
                alt="Admission Status Check"
                className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                  Admission Office
                </p>
                <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
                  Track Session 2026–27 Application Status
                </h2>
                <Link
                  href="/login"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 hover:underline"
                >
                  <FiSearch /> Check Admission Status
                </Link>
              </div>
            </div>
          </div>

          {/* PUBLISHED CIRCULARS WITH 1-CLICK WHATSAPP SHARE */}
          <div className="mt-9">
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
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {notices.map((n) => (
                  <article
                    key={n.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex gap-3.5">
                      <img
                        src={resolveNoticeImage(n.image_url)}
                        alt={n.title}
                        className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
                      />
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
