"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiAward,
  FiBell,
  FiBookOpen,
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiLayers,
  FiMail,
  FiMapPin,
  FiMaximize2,
  FiMonitor,
  FiPhone,
  FiShield,
  FiStar,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { FaMosque, FaWhatsapp } from "react-icons/fa";
import { supabase } from "@/lib/supabase/client";
import {
  DEFAULT_GALLERY_ITEMS,
  fetchGalleryItems,
  GalleryItem,
} from "@/lib/site-media";
import { useSiteMedia } from "@/app/components/SiteMediaProvider";

type Notice = {
  id: string;
  title: string;
  description: string | null;
  notice_date: string | null;
  image_url: string | null;
  important: boolean;
};

type Course = {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  image_url: string | null;
};

type Teacher = {
  id: string;
  name: string;
  subject: string;
  image_url: string | null;
  short_details: string | null;
};

type Topper = {
  id: string;
  student_name: string;
  rank: string;
  description: string | null;
  photo_url: string | null;
  exam_name: string | null;
  course: string | null;
};

const FACILITIES = [
  { icon: FaMosque, title: "Grand Masjid", desc: "Five daily Salah & tarbiyat" },
  { icon: FiBookOpen, title: "Madrasa Library", desc: "Arabic & modern books" },
  { icon: FiMonitor, title: "Computer Lab", desc: "Practical digital literacy" },
  { icon: FiShield, title: "Safe Hostel", desc: "24/7 supervised campus care" },
];

const ADMISSION_STEPS = [
  { no: "01", title: "Online Form", detail: "Student & guardian details in 3 minutes." },
  { no: "02", title: "Documents", detail: "Upload photo & Aadhaar or Birth Certificate." },
  { no: "03", title: "Assessment", detail: "Short interaction with our Asatizah." },
  { no: "04", title: "Student ID", detail: "Receive portal access, ID card & fee ledger." },
];

const REVIEWS = [
  {
    role: "Parent · Hifz Track",
    quote: "The discipline, daily Salah routine, and gentle mentorship transformed our child's character.",
  },
  {
    role: "Guardian · Katihar",
    quote: "Balances authentic Deeni education with English, Maths, and campus cleanliness sincerely.",
  },
  {
    role: "Senior Student",
    quote: "Asatizah teach with patience and warmth. The campus feels peaceful like a second home.",
  },
];

function fmtDate(d: string | null) {
  if (!d) return "Latest";
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function HomeClient() {
  const { media } = useSiteMedia();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [toppers, setToppers] = useState<Topper[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);

  const [activeStep, setActiveStep] = useState(0);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const [enquiry, setEnquiry] = useState({ name: "", mobile: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const heroMedia = media.hero;
  const aboutMedia = media.about;

  useEffect(() => {
    let active = true;
    async function load() {
      const [nQ, cQ, tQ, tpQ, gRes] = await Promise.all([
        supabase
          .from("notices")
          .select("id,title,description,notice_date,image_url,important")
          .eq("published", true)
          .order("important", { ascending: false })
          .order("notice_date", { ascending: false })
          .limit(6),
        supabase
          .from("courses")
          .select("id,name,description,duration,image_url")
          .eq("active", true)
          .order("created_at", { ascending: true })
          .limit(6),
        supabase
          .from("teachers")
          .select("id,name,subject,image_url,short_details")
          .eq("active", true)
          .order("display_order", { ascending: true }),
        supabase
          .from("toppers")
          .select("id,student_name,rank,description,photo_url,exam_name,course")
          .eq("active", true)
          .order("created_at", { ascending: false }),
        fetchGalleryItems(true),
      ]);
      if (!active) return;
      setNotices((nQ.data || []) as Notice[]);
      setCourses((cQ.data || []) as Course[]);
      setTeachers((tQ.data || []) as Teacher[]);
      setToppers((tpQ.data || []) as Topper[]);
      setGallery(gRes.items);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const s = new Set<string>();
    gallery.forEach((g) => g.category?.trim() && s.add(g.category.trim()));
    return ["All", ...Array.from(s)];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (selectedCategory === "All") return gallery;
    return gallery.filter((g) => (g.category || "").trim() === selectedCategory);
  }, [gallery, selectedCategory]);

  const safeGalleryIdx = filteredGallery.length
    ? Math.min(activeGalleryIdx, filteredGallery.length - 1)
    : 0;
  const featuredGallery = filteredGallery[safeGalleryIdx] || null;
  const activeLightbox = lightboxIdx !== null ? filteredGallery[lightboxIdx] : null;

  useEffect(() => {
    if (!selectedNotice && lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedNotice(null);
        setLightboxIdx(null);
      }
      if (lightboxIdx !== null && filteredGallery.length > 1) {
        if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? null : (i + 1) % filteredGallery.length));
        if (e.key === "ArrowLeft") setLightboxIdx((i) => (i === null ? null : (i - 1 + filteredGallery.length) % filteredGallery.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedNotice, lightboxIdx, filteredGallery.length]);

  async function submitEnquiry(e: FormEvent) {
    e.preventDefault();
    setSentMsg("");
    setErrMsg("");
    if (!enquiry.name.trim() || !enquiry.mobile.trim() || !enquiry.subject.trim() || !enquiry.message.trim()) {
      setErrMsg("Please fill in all required fields.");
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase.from("enquiries").insert([
        {
          name: enquiry.name.trim(),
          mobile: enquiry.mobile.trim(),
          email: null,
          subject: enquiry.subject.trim(),
          message: enquiry.message.trim(),
          status: "new",
        },
      ]);
      if (error) throw error;
      setSentMsg("JazakAllahu Khairan! Your enquiry has been submitted successfully.");
      setEnquiry({ name: "", mobile: "", subject: "", message: "" });
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : "Could not submit enquiry.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* NEAT & CLEAN HERO: MADRASA NAME + FEATURED CAMPUS VISUAL */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] text-white">
        <div className="d2-geo-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-[700px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.16) 50%, transparent 75%)",
          }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-14">
          {/* LEFT: PURE IDENTITY — MADRASA NAME + MINIMAL ACTION */}
          <div className="min-w-0 text-center lg:col-span-5 lg:text-left">
            <p className="font-arabic d2-rise text-2xl font-bold text-amber-300 sm:text-3xl" dir="rtl">
              مدرسہ مجمع البحرین بیجول
            </p>

            <h1 className="d2-rise-d1 mt-2 text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">
              Madrasa{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
                Majmaul Bahrain
              </span>
            </h1>

            <p className="d2-rise-d2 mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-emerald-100/80 sm:text-sm">
              <FiMapPin className="text-amber-300" /> Bijol · Katihar, Bihar
            </p>

            <div className="d2-rise-d2 mt-6 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              <Link
                href="/admission"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 text-xs font-extrabold text-emerald-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 sm:text-sm"
              >
                Admissions 2026–27 <FiArrowRight />
              </Link>
              <a
                href="#courses"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-emerald-950 sm:text-sm"
              >
                Courses
              </a>
            </div>
          </div>

          {/* RIGHT: CLEAN UNCLUTTERED HERO IMAGE */}
          <div className="min-w-0 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-emerald-950/60 p-2 shadow-2xl backdrop-blur-xl sm:p-2.5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-emerald-900">
                {heroMedia.is_visible && heroMedia.image_url ? (
                  <img
                    src={heroMedia.image_url}
                    alt={heroMedia.alt_text || "Madrasa Majmaul Bahrain Bijol"}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-900 to-emerald-950 text-amber-300">
                    <FaMosque className="text-6xl opacity-40" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE NOTICE MARQUEE STRIP */}
      {notices.length > 0 && (
        <div className="overflow-hidden border-y border-emerald-900/10 bg-emerald-950 py-2 text-white">
          <div className="d2-marquee-track items-center gap-8 px-4">
            {[...notices, ...notices].map((n, idx) => (
              <button
                key={`${n.id}-${idx}`}
                type="button"
                onClick={() => setSelectedNotice(n)}
                className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-emerald-100 hover:text-amber-300"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                  <FiBell /> {n.important ? "IMPORTANT" : "NOTICE"}
                </span>
                <span>{n.title}</span>
                <span className="text-emerald-400">· {fmtDate(n.notice_date)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* COMPACT ABOUT & FACILITIES HORIZONTAL BENTO */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
          {aboutMedia.is_visible && aboutMedia.image_url && (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
              <img
                src={aboutMedia.image_url}
                alt={aboutMedia.alt_text || "About Madrasa"}
                className="h-52 w-full object-cover sm:h-60 lg:h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/80 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                  <FiCheckCircle /> Disciplined Campus
                </span>
              </div>
            </div>
          )}

          <div className={`flex flex-col justify-between gap-4 ${aboutMedia.is_visible && aboutMedia.image_url ? "lg:col-span-8" : "lg:col-span-12"}`}>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                    About Madrasa
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                    {aboutMedia.title || "Authentic Deeni & Modern Education"}
                  </h2>
                </div>
                <Link
                  href="/admission"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Apply <FiArrowRight />
                </Link>
              </div>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                {aboutMedia.subtitle ||
                  "Dedicated to nurturing students with strong Iman, noble character, and balanced Islamic and contemporary learning."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {FACILITIES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-base text-emerald-700">
                      <Icon />
                    </span>
                    <div className="mt-2.5">
                      <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">{f.title}</h3>
                      <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{f.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* COURSES: COMPACT HORIZONTAL ROWS */}
      <section id="courses" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
              <FiLayers /> Programmes
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Courses We Offer
            </h2>
          </div>
          <Link href="/courses" className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:underline sm:text-sm">
            All Courses <FiArrowRight />
          </Link>
        </div>

        <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3">
          {courses.map((c, idx) => (
            <article
              key={c.id}
              className="group flex w-[80vw] max-w-[320px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-emerald-400 hover:shadow-md md:w-auto md:max-w-none"
            >
              {c.image_url ? (
                <img
                  src={c.image_url}
                  alt={c.name}
                  loading="lazy"
                  className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 text-white">
                  <FiBookOpen className="text-lg" />
                  <span className="mt-1 font-mono text-[10px] font-bold text-amber-300">0{idx + 1}</span>
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{c.name}</h3>
                  <Link
                    href="/admission"
                    aria-label={`Enroll in ${c.name}`}
                    className="shrink-0 rounded-lg bg-emerald-50 p-1.5 text-emerald-800 hover:bg-emerald-800 hover:text-white"
                  >
                    <FiArrowUpRight className="text-xs" />
                  </Link>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-600 sm:text-xs">
                  {c.description || "Structured Islamic & academic instruction."}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  <FiClock className="text-[10px]" /> {c.duration || "Regular"}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* NOTICE BOARD: COMPACT HORIZONTAL CARDS */}
      <section id="notices" className="bg-white py-9 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                <FiBell /> Official Circulars
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Notice Board
              </h2>
            </div>
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Tap to read circular</p>
          </div>

          {notices.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No published notices right now.
            </div>
          ) : (
            <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3">
              {notices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="group flex w-[78vw] max-w-[320px] shrink-0 snap-start items-center gap-3 rounded-2xl border border-slate-200 bg-[#F9FBF9] p-3 text-left transition hover:border-emerald-300 hover:shadow-md md:w-auto md:max-w-none"
                >
                  {n.image_url ? (
                    <img
                      src={n.image_url}
                      alt={n.title}
                      loading="lazy"
                      className="h-16 w-16 shrink-0 rounded-xl bg-slate-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-lg text-emerald-800">
                      <FiBell />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                        <FiCalendar /> {fmtDate(n.notice_date)}
                      </span>
                      {n.important && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 font-extrabold text-rose-700">
                          Important
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate text-sm font-extrabold text-slate-900">{n.title}</h3>
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      View Details <FiArrowRight className="transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ASATIZAH / FACULTY: COMPACT PORTRAIT ROW & STRIP */}
      {teachers.length > 0 && (
        <section id="teachers" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                <FiUsers /> Faculty
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Meet Our Asatizah
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 sm:text-xs">Mentors &amp; Scholars</p>
          </div>

          <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
            {teachers.map((t) => (
              <article
                key={t.id}
                className="group flex w-[74vw] max-w-[290px] shrink-0 snap-start items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-emerald-300 hover:shadow-md sm:w-auto sm:max-w-none"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {t.image_url ? (
                    <img
                      src={t.image_url}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl text-slate-300">
                      <FiUser />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                    {t.subject}
                  </span>
                  <h3 className="mt-1 line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                    {t.name}
                  </h3>
                  {t.short_details && (
                    <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{t.short_details}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* COMPACT TOPPERS STRIP (WHEN PUBLISHED) */}
      {toppers.length > 0 && (
        <section id="toppers" className="bg-gradient-to-br from-emerald-950 via-[#072B1F] to-slate-950 py-10 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300">
                  <FiAward /> Academic Honours
                </p>
                <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Our Shining Toppers</h2>
              </div>
            </div>

            <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
              {toppers.map((tp) => (
                <article
                  key={tp.id}
                  className="flex w-[72vw] max-w-[280px] shrink-0 snap-start items-center gap-3 rounded-2xl border border-amber-300/25 bg-white/5 p-3 backdrop-blur-md sm:w-auto sm:max-w-none"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-emerald-900">
                    {tp.photo_url ? (
                      <img src={tp.photo_url} alt={tp.student_name} className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl text-amber-300">
                        <FiAward />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-emerald-950">
                      Rank {tp.rank}
                    </span>
                    <h3 className="mt-1 truncate text-sm font-extrabold text-white">{tp.student_name}</h3>
                    {tp.course && <p className="truncate text-[11px] font-semibold text-emerald-200">{tp.course}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CAMPUS GALLERY SHOWCASE */}
      <section id="gallery" className="bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Visual Tour
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Campus Gallery
              </h2>
            </div>

            {categories.length > 2 && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setActiveGalleryIdx(0);
                      setLightboxIdx(null);
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-1 text-[11px] font-extrabold transition ${
                      selectedCategory === cat
                        ? "bg-emerald-800 text-white shadow"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {featuredGallery && (
            <div className="mt-5 grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <button
                  type="button"
                  onClick={() => setLightboxIdx(safeGalleryIdx)}
                  className="group relative block aspect-[16/9] max-h-[400px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-md"
                >
                  <img
                    src={featuredGallery.image_url}
                    alt={featuredGallery.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white sm:p-5">
                    <div>
                      {featuredGallery.category && (
                        <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                          {featuredGallery.category}
                        </span>
                      )}
                      <h3 className="mt-1.5 text-base font-extrabold sm:text-xl">{featuredGallery.title}</h3>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow">
                      <FiMaximize2 className="text-sm" />
                    </span>
                  </div>
                </button>
              </div>

              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 lg:col-span-4 lg:max-h-[400px] lg:flex-col lg:overflow-y-auto">
                {filteredGallery.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={`flex w-52 shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition lg:w-full ${
                      safeGalleryIdx === idx
                        ? "border-emerald-600 bg-emerald-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <img
                      src={g.image_url}
                      alt={g.title}
                      className="h-14 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        {g.category || "Campus"}
                      </p>
                      <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">{g.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* COMPACT ADMISSION STEPS + TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-5 text-white shadow-xl sm:p-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                Admissions 2026–27
              </p>
              <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                4 Simple Steps to Apply
              </h2>
            </div>
            <Link
              href="/admission"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-emerald-950 shadow hover:bg-amber-300 sm:text-sm"
            >
              Start Application <FiArrowRight />
            </Link>
          </div>

          <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
            {ADMISSION_STEPS.map((st, idx) => (
              <button
                key={st.no}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`flex w-[68vw] max-w-[250px] shrink-0 snap-start items-start gap-3 rounded-2xl border p-3.5 text-left transition sm:w-auto sm:max-w-none ${
                  activeStep === idx
                    ? "border-amber-300 bg-white/15"
                    : "border-white/15 bg-white/5 hover:bg-white/10"
                }`}
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-[11px] font-black text-emerald-950">
                  {st.no}
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-white sm:text-sm">{st.title}</h3>
                  <p className="mt-0.5 text-[11px] leading-4 text-emerald-100/80">{st.detail}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
          {REVIEWS.map((r) => (
            <div key={r.role} className="w-[78vw] max-w-[310px] shrink-0 snap-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:w-auto md:max-w-none">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                  {r.role}
                </p>
                <div className="flex gap-0.5 text-amber-500">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <FiStar key={n} className="fill-amber-400 text-xs" />
                  ))}
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-5 text-slate-600 sm:text-sm">“{r.quote}”</p>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT & MAP */}
      <section id="contact" className="mx-auto max-w-7xl overflow-hidden px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid min-w-0 gap-5 lg:grid-cols-12">
          <div className="min-w-0 overflow-hidden rounded-2xl bg-emerald-950 p-5 text-white shadow-lg sm:p-6 lg:col-span-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
              Contact Office
            </p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Get In Touch</h2>
            <p className="mt-1.5 text-xs leading-5 text-emerald-100/80">
              Village Bijol, Post Madhepur, P.S. Telta, District Katihar, Bihar – 854317
            </p>
            <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <a href="tel:+919076699707" className="flex min-w-0 items-center gap-2.5 rounded-xl bg-white/10 p-3 hover:bg-white/15">
                <FiPhone className="shrink-0 text-amber-300" />
                <span className="truncate font-bold">+91 9076699707</span>
              </a>
              <a href="tel:+917050715178" className="flex min-w-0 items-center gap-2.5 rounded-xl bg-white/10 p-3 hover:bg-white/15">
                <FiPhone className="shrink-0 text-amber-300" />
                <span className="truncate font-bold">+91 7050715178</span>
              </a>
              <a
                href="https://wa.me/917050715178"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-2.5 rounded-xl bg-green-600/25 p-3 ring-1 ring-green-400/30 hover:bg-green-600/35"
              >
                <FaWhatsapp className="shrink-0 text-base text-green-400" />
                <span className="truncate font-bold">Chat on WhatsApp</span>
              </a>
              <a href="mailto:madrasamajmaulbahrainbijol@gmail.com" className="flex min-w-0 items-center gap-2.5 rounded-xl bg-white/10 p-3 hover:bg-white/15">
                <FiMail className="shrink-0 text-amber-300" />
                <span className="min-w-0 break-all text-xs font-semibold">
                  madrasamajmaulbahrainbijol@gmail.com
                </span>
              </a>
            </div>
          </div>

          <form
            onSubmit={submitEnquiry}
            className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7"
          >
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
              Online Enquiry
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Send Us A Message
            </h3>

            {sentMsg && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 sm:text-sm">
                {sentMsg}
              </div>
            )}
            {errMsg && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700 sm:text-sm">
                {errMsg}
              </div>
            )}

            <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
              <input
                value={enquiry.name}
                onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                placeholder="Your Full Name *"
                required
                className="w-full min-w-0 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
              <input
                value={enquiry.mobile}
                onChange={(e) => setEnquiry({ ...enquiry, mobile: e.target.value })}
                placeholder="Mobile Number *"
                inputMode="numeric"
                required
                className="w-full min-w-0 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <input
              value={enquiry.subject}
              onChange={(e) => setEnquiry({ ...enquiry, subject: e.target.value })}
              placeholder="Subject *"
              required
              className="mt-3 w-full min-w-0 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
            <textarea
              rows={3}
              value={enquiry.message}
              onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
              placeholder="Write your enquiry here *"
              required
              className="mt-3 w-full min-w-0 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              disabled={sending}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-xs font-extrabold text-white shadow transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto sm:text-sm"
            >
              {sending ? "Submitting..." : "Submit Enquiry"} <FiArrowRight />
            </button>
          </form>
        </div>

        {/* MAP */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-[240px] w-full sm:h-[300px]">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3592.8979884556347!2d87.82904017370751!3d25.77393280810274!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39e549bbc112b099%3A0x746c4a891e90160a!2sMadrasa%20Majmaul%20bahrain%20bijol!5e0!3m2!1sen!2sin!4v1787115327057!5m2!1sen!2sin"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="Madrasa Majmaul Bahrain Bijol Location"
            />
          </div>
        </div>
      </section>

      {/* NOTICE MODAL */}
      {selectedNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 text-slate-900 shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-extrabold text-emerald-700">{fmtDate(selectedNotice.notice_date)}</p>
                <h3 className="mt-1 text-xl font-extrabold">{selectedNotice.title}</h3>
              </div>
              <button
                type="button"
                aria-label="Close notice"
                onClick={() => setSelectedNotice(null)}
                className="rounded-full bg-slate-100 p-2"
              >
                <FiX />
              </button>
            </div>
            {selectedNotice.image_url && (
              <img src={selectedNotice.image_url} alt={selectedNotice.title} className="mt-4 max-h-80 w-full rounded-2xl bg-slate-100 object-contain" />
            )}
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {selectedNotice.description || "Contact madrasa office for complete circular details."}
            </p>
          </div>
        </div>
      )}

      {/* LIGHTBOX */}
      {activeLightbox && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-slate-950 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-sm font-bold">{activeLightbox.title}</span>
              <button
                type="button"
                aria-label="Close lightbox"
                onClick={() => setLightboxIdx(null)}
                className="rounded-full bg-white/10 p-2"
              >
                <FiX />
              </button>
            </div>
            <div className="relative flex items-center justify-center bg-black p-3">
              <img src={activeLightbox.image_url} alt={activeLightbox.title} className="max-h-[70vh] w-auto max-w-full rounded-xl object-contain" />
              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => setLightboxIdx((lightboxIdx - 1 + filteredGallery.length) % filteredGallery.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white"
                  >
                    <FiChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % filteredGallery.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white"
                  >
                    <FiChevronRight />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
