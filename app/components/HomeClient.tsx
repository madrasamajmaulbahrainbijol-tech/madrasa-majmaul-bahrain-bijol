"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiAward,
  FiBell,
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiHeart,
  FiLayers,
  FiMail,
  FiMapPin,
  FiMaximize2,
  FiPhone,
  FiSearch,
  FiStar,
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
import {
  FACILITY_CARDS,
  resolveCourseImage,
  resolveNoticeImage,
  WHY_CHOOSE_US_ITEMS,
} from "@/lib/media-fallbacks";
import { useSiteMedia } from "@/app/components/SiteMediaProvider";
import NoticeShareActions from "@/app/components/NoticeShareActions";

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

const ADMISSION_STEPS = [
  { no: "01", title: "Online Form", detail: "Student & guardian details in 3 minutes." },
  { no: "02", title: "Documents", detail: "Upload photo & Aadhaar or Birth Certificate." },
  { no: "03", title: "Assessment", detail: "Friendly interaction with Asatizah." },
  { no: "04", title: "Student ID", detail: "Receive portal access & digital ID card." },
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
  const { media, resultsHeroCta } = useSiteMedia();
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
  const heroResultCta = resultsHeroCta;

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
      {/* NEAT & CLEAN HERO: MADRASA NAME + HERO CAMPUS IMAGE */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] text-white">
        <div className="d2-geo-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-[700px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.16) 50%, transparent 75%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-12 sm:pt-9 lg:px-8 lg:pb-14 lg:pt-10">
          {/* MAJESTIC FULL-WIDTH URDU CALLIGRAPHY MASTHEAD */}
          <div className="d2-rise mb-5 border-b border-white/10 pb-4 text-center sm:mb-7 sm:pb-5">
            <p
              className="font-arabic mx-auto max-w-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-100 bg-clip-text text-[clamp(2.05rem,8.4vw,4.75rem)] font-bold leading-[1.32] tracking-normal text-transparent drop-shadow-[0_4px_24px_rgba(251,191,36,0.22)]"
              dir="rtl"
            >
              مدرسہ مجمع البحرین بیجول
            </p>
          </div>

          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 text-center lg:col-span-5 lg:text-left">
              <h1 className="d2-rise-d1 text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">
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
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 text-xs font-extrabold text-emerald-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 sm:h-11 sm:px-5 sm:text-sm"
              >
                Admissions 2026–27 <FiArrowRight />
              </Link>
              <Link
                href="/donate"
                className="d2-donate-glow inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300/70 bg-gradient-to-r from-emerald-500 to-teal-400 px-4 text-xs font-black text-emerald-950 transition hover:scale-[1.03] hover:brightness-105 sm:h-11 sm:px-5 sm:text-sm"
              >
                <FiStar className="fill-emerald-950 text-xs" /> Donate Now
              </Link>
              {heroResultCta?.is_visible && (
                <Link
                  href="/results"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/55 bg-white/10 px-4 text-xs font-extrabold text-amber-200 backdrop-blur-sm transition hover:bg-amber-300 hover:text-emerald-950 sm:h-11 sm:px-5 sm:text-sm"
                >
                  <FiSearch className="text-xs" /> {heroResultCta.title || "Check Results"}
                </Link>
              )}
            </div>
          </div>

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

      {/* ABOUT & FACILITIES GRID */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
          {aboutMedia.is_visible && aboutMedia.image_url && (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
              <img
                src={aboutMedia.image_url}
                alt={aboutMedia.alt_text || "About Madrasa"}
                className="h-48 w-full object-cover sm:h-56 lg:h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/80 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                  <FiCheckCircle /> Disciplined Campus
                </span>
              </div>
            </div>
          )}

          <div className={`flex flex-col justify-between gap-3.5 ${aboutMedia.is_visible && aboutMedia.image_url ? "lg:col-span-8" : "lg:col-span-12"}`}>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                    About Madrasa
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                    {aboutMedia.title || "Authentic Deeni & Modern Education"}
                  </h2>
                </div>
                <Link
                  href="/admission"
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Apply <FiArrowRight />
                </Link>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">
                {aboutMedia.subtitle ||
                  "Dedicated to nurturing students with strong Iman, noble character, and balanced Islamic and contemporary learning."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {FACILITY_CARDS.map((f) => (
                <div
                  key={f.title}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <div className="h-20 w-full overflow-hidden bg-slate-100 sm:h-24">
                    <img
                      src={f.image}
                      alt={f.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5 sm:p-3">
                    <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">{f.title}</h3>
                    <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* COURSES: 2 CARDS/ROW MOBILE, 3 CARDS/ROW DESKTOP */}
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

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {courses.map((c, idx) => (
            <article
              key={c.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
            >
              <div className="relative h-24 w-full overflow-hidden bg-slate-100 sm:h-36">
                <img
                  src={resolveCourseImage(c.name, c.image_url)}
                  alt={c.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <span className="absolute left-2 top-2 rounded-full bg-emerald-950/80 px-2 py-0.5 font-mono text-[10px] font-extrabold text-amber-300 backdrop-blur-xs">
                  0{idx + 1}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-3 sm:p-4">
                <h3 className="line-clamp-1 text-xs font-extrabold text-slate-900 sm:text-base">
                  {c.name}
                </h3>
                <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-4 text-slate-600 sm:text-xs sm:leading-5">
                  {c.description || "Structured Islamic & academic instruction."}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2.5">
                  <span className="inline-flex items-center gap-1 truncate rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    <FiClock className="shrink-0 text-[10px]" /> {c.duration || "Regular"}
                  </span>
                  <Link
                    href="/admission"
                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold text-emerald-800 hover:text-emerald-600"
                  >
                    Enroll <FiArrowUpRight />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US: 2 CARDS/ROW MOBILE, 4 CARDS/ROW DESKTOP WITH RELEVANT PHOTOGRAPHS */}
      <section id="why-us" className="mx-auto max-w-7xl px-4 pb-8 pt-2 sm:px-6 sm:pb-10 lg:px-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
              <FiHeart /> Why Choose Us
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Why Parents Trust Our Madrasa
            </h2>
          </div>
          <Link href="/admission" className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:underline sm:text-sm">
            Apply Now <FiArrowRight />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {WHY_CHOOSE_US_ITEMS.map((item) => (
            <article
              key={item.title}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
            >
              <div className="relative h-24 w-full overflow-hidden bg-slate-100 sm:h-32">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <span className="absolute bottom-2 left-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-emerald-950 shadow">
                  {item.badge}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-3 sm:p-4">
                <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">{item.title}</h3>
                <p className="mt-1 line-clamp-3 text-[11px] leading-4 text-slate-600 sm:text-xs sm:leading-5">
                  {item.desc}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* NOTICE BOARD: COMPACT GRID (2/ROW MOBILE, 3/ROW DESKTOP WHEN 2+) */}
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
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Tap card to read</p>
          </div>

          {notices.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No published notices right now.
            </div>
          ) : (
            <div
              className={`mt-5 grid gap-3 md:gap-4 ${
                notices.length === 1
                  ? "max-w-xs grid-cols-1 sm:max-w-sm"
                  : "grid-cols-2 md:grid-cols-3"
              }`}
            >
              {notices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F9FBF9] text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <div className="relative h-24 w-full overflow-hidden bg-slate-100 sm:h-32">
                    <img
                      src={resolveNoticeImage(n.image_url)}
                      alt={n.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {!n.image_url && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-emerald-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-xs">
                        Official Notice
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                        <FiCalendar /> {fmtDate(n.notice_date)}
                      </span>
                      {n.important && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 font-extrabold text-rose-700">
                          Important
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 text-xs font-extrabold text-slate-900 sm:text-sm">
                      {n.title}
                    </h3>
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      Read Notice <FiArrowRight className="transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ASATIZAH / FACULTY: 2 CARDS/ROW MOBILE, 3-4 CARDS/ROW DESKTOP */}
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

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {teachers.map((t) => (
              <article
                key={t.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div className="relative h-32 w-full overflow-hidden bg-slate-100 sm:h-40">
                  <img
                    src={t.image_url || "/classroom.jpg"}
                    alt={t.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 left-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-emerald-950 shadow">
                    {t.subject}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                    {t.name}
                  </h3>
                  {t.short_details && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500">
                      {t.short_details}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TOPPERS GRID (2/ROW MOBILE, 4/ROW DESKTOP WHEN PUBLISHED) */}
      {toppers.length > 0 && (
        <section id="toppers" className="bg-gradient-to-br from-emerald-950 via-[#072B1F] to-slate-950 py-10 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300">
                  <FiAward /> Academic Honours
                </p>
                <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Our Shining Toppers</h2>
              </div>
              <Link
                href="/results"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 hover:underline sm:text-sm"
              >
                Full Results &amp; Notices <FiArrowRight />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
              {toppers.map((tp) => (
                <article
                  key={tp.id}
                  className="overflow-hidden rounded-2xl border border-amber-300/25 bg-white/5 p-2.5 backdrop-blur-md"
                >
                  <div className="relative h-28 w-full overflow-hidden rounded-xl bg-emerald-900 sm:h-36">
                    <img
                      src={tp.photo_url || "/students.jpg"}
                      alt={tp.student_name}
                      className="h-full w-full object-cover object-top"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-emerald-950">
                      Rank {tp.rank}
                    </span>
                  </div>
                  <div className="mt-2.5 text-center">
                    <h3 className="truncate text-xs font-extrabold text-white sm:text-sm">{tp.student_name}</h3>
                    {tp.course && <p className="mt-0.5 truncate text-[10px] font-semibold text-amber-300">{tp.course}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* STUDENT PORTAL, RESULTS & DONATION QUICK STRIP */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/results"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-50 to-amber-50/70 p-4 shadow-sm transition hover:border-emerald-500 hover:shadow-md"
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/annual-program.jpg"
                alt="Exam Results"
                className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-extrabold text-emerald-950">Check Results &amp; Marksheet</h3>
                <p className="truncate text-[11px] font-semibold text-emerald-800/80">Instant Result by Student ID &amp; DOB</p>
              </div>
            </div>
            <FiArrowRight className="shrink-0 text-emerald-800 transition group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/login"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/students.jpg"
                alt="Student Portal"
                className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-extrabold text-slate-900">Student Portal</h3>
                <p className="truncate text-[11px] text-slate-500">Attendance, fees &amp; digital ID card</p>
              </div>
            </div>
            <FiArrowRight className="shrink-0 text-emerald-700 transition group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/donate"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-[#041D15] to-[#083526] p-4 text-white shadow-sm transition hover:brightness-110"
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/prayer-hall.jpg"
                alt="Sadaqah & Donate"
                className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-amber-300/50"
              />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-extrabold text-white">Sadaqah &amp; Donate</h3>
                <p className="truncate text-[11px] text-emerald-200/80">Dynamic UPI QR &amp; instant bank details</p>
              </div>
            </div>
            <FiArrowRight className="shrink-0 text-amber-300 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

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
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setActiveGalleryIdx(0);
                      setLightboxIdx(null);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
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
              <div className="lg:col-span-7">
                <button
                  type="button"
                  onClick={() => setLightboxIdx(safeGalleryIdx)}
                  className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-md"
                >
                  <img
                    src={featuredGallery.image_url}
                    alt={featuredGallery.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
                    <div>
                      {featuredGallery.category && (
                        <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                          {featuredGallery.category}
                        </span>
                      )}
                      <h3 className="mt-1 text-sm font-extrabold sm:text-lg">{featuredGallery.title}</h3>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow">
                      <FiMaximize2 className="text-xs" />
                    </span>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 lg:col-span-5 lg:grid-cols-2 lg:content-start">
                {filteredGallery.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={`group overflow-hidden rounded-xl border p-1.5 text-left transition ${
                      safeGalleryIdx === idx
                        ? "border-emerald-600 bg-emerald-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <img
                      src={g.image_url}
                      alt={g.title}
                      className="h-16 w-full rounded-lg object-cover sm:h-20"
                    />
                    <p className="mt-1.5 truncate px-0.5 text-[11px] font-extrabold text-slate-900">
                      {g.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ADMISSION STEPS (2x2 MOBILE GRID, 4/ROW DESKTOP) + REVIEWS */}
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

          <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
            {ADMISSION_STEPS.map((st, idx) => (
              <button
                key={st.no}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  activeStep === idx
                    ? "border-amber-300 bg-white/15"
                    : "border-white/15 bg-white/5 hover:bg-white/10"
                }`}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-[11px] font-black text-emerald-950">
                  {st.no}
                </span>
                <h3 className="mt-2 text-xs font-extrabold text-white sm:text-sm">{st.title}</h3>
                <p className="mt-0.5 text-[11px] leading-4 text-emerald-100/80">{st.detail}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {REVIEWS.map((r) => (
            <div key={r.role} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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
              <p className="mt-2 text-xs leading-5 text-slate-600 sm:text-sm">“{r.quote}”</p>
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
            <div className="mt-5 border-t border-slate-100 pt-4">
              <NoticeShareActions notice={selectedNotice} />
            </div>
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
