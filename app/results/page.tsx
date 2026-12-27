import Link from "next/link";
import { FiAward, FiBell, FiCalendar, FiCheckCircle, FiSearch, FiStar } from "react-icons/fi";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import NoticeShareActions from "../components/NoticeShareActions";
import PublicResultChecker, { CatalogExam } from "../components/PublicResultChecker";
import { publicSupabase } from "../lib/supabase/public";
import { formatNoticeDateLabel } from "@/lib/share-helpers";
import { resolveNoticeImage } from "@/lib/media-fallbacks";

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
  const toppers = (toppersRes.data || []) as Topper[];
  const notices = (noticesRes.data || []) as Notice[];

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[#F6F8F6] text-slate-900">
        {/* COMPACT EXECUTIVE HERO — INSTANT RESULT PORTAL APPEARS IMMEDIATELY */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-7 text-white sm:px-6 sm:py-9">
          <div className="d2-geo-grid pointer-events-none absolute inset-0" />
          <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-4 md:flex-row md:items-center">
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
                Published exams dekhein, apna Student ID / Application Number aur Date of Birth enter karke exam select karein aur PDF marksheet download karein.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-emerald-950 shadow-sm hover:brightness-105 sm:text-sm"
              >
                <FiCheckCircle /> Student Portal
              </Link>
              <Link
                href="/admission"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white hover:text-emerald-950 sm:text-sm"
              >
                Apply Admission
              </Link>
            </div>
          </div>
        </section>

        {/* ABOVE THE FOLD: INTERACTIVE RESULT PORTAL + PUBLISHED EXAMS CATALOG */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <PublicResultChecker examCatalog={examCatalog} />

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

          {/* PUBLISHED TOPPERS */}
          <div className="mt-8">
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
              <div className="mt-4 grid gap-4 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:grid-cols-[200px_1fr] sm:items-center">
                <img
                  src="/annual-program.jpg"
                  alt="Annual Honours Ceremony"
                  className="h-36 w-full rounded-2xl object-cover"
                />
                <div>
                  <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-900">
                    Examination Honours Board
                  </span>
                  <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                    Merit List &amp; Toppers Showcase
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
                    Annual aur Half Yearly exams ke toppers admin dwara publish hote hi yahan dikhenge. Enrolled students upar **Student ID &amp; Date of Birth** daal kar apna individual result check aur download kar sakte hain.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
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
                        <img
                          src="/students.jpg"
                          alt={tp.student_name}
                          className="h-full w-full object-cover opacity-85"
                        />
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
