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
  { icon: FaMosque, title: "Grand Masjid", desc: "Serene prayer hall for five daily congregational Salah & spiritual tarbiyat." },
  { icon: FiBookOpen, title: "Islamic & Modern Library", desc: "Curated classical Arabic texts alongside school & competitive reference books." },
  { icon: FiMonitor, title: "Computer Education", desc: "Practical digital skills empowering students for contemporary careers." },
  { icon: FiShield, title: "Safe Residential Hostel", desc: "Clean, disciplined, 24/7 supervised campus care with hygienic meals." },
];

const ADMISSION_STEPS = [
  {
    no: "01",
    title: "Fill Online Form",
    detail: "Enter student, father/guardian, residential address, and preferred programme details in 3 minutes.",
  },
  {
    no: "02",
    title: "Upload Photo & ID",
    detail: "Attach a clear passport-size student photograph along with Aadhaar Card or Birth Certificate.",
  },
  {
    no: "03",
    title: "Office Interaction",
    detail: "Receive your application number and attend a friendly assessment with our Madrasa Asatizah.",
  },
  {
    no: "04",
    title: "Student Portal Access",
    detail: "Once approved, receive your official Student ID, digital ID card, marksheets & fee ledger access.",
  },
];

const REVIEWS = [
  {
    role: "Parent of Hifz Student",
    quote: "The discipline, daily Salah routine, and gentle guidance of the teachers transformed our child's character and confidence.",
  },
  {
    role: "Guardian · Katihar",
    quote: "Rarely do you find a madrasa that balances authentic Deeni knowledge with English, Maths, and cleanliness so sincerely.",
  },
  {
    role: "Senior Student",
    quote: "Our Asatizah explain every lesson with patience and care. The campus feels peaceful like a second home.",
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
      {/* CINEMATIC SANCTUARY HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] text-white">
        <div className="d2-geo-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.18) 50%, transparent 75%)",
          }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-7 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-20 lg:pt-14">
          {/* LEFT: AUTHENTIC CALLIGRAPHY + BOLD HEADLINE + CTAS */}
          <div className="min-w-0 lg:col-span-6">
            <div className="d2-rise inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-emerald-200 backdrop-blur-md sm:text-xs">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Admissions Open · Session 2026–27
            </div>

            <p className="font-arabic d2-rise mt-4 text-2xl font-bold text-amber-300 sm:text-3xl lg:text-4xl" dir="rtl">
              مدرسہ مجمع البحرین بیجول
            </p>

            <h1 className="d2-rise-d1 mt-3 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Where{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
                Islamic Wisdom
              </span>{" "}
              Meets Modern Excellence.
            </h1>

            <p className="d2-rise-d2 mt-4 max-w-xl text-sm leading-6 text-emerald-100/85 sm:text-base sm:leading-7">
              {heroMedia.subtitle ||
                "Madrasa Majmaul Bahrain Bijol nurtures confident, disciplined students through Hifz-ul-Quran, Darse Nizami, and modern academic education."}
            </p>

            {/* ACTION BUTTONS */}
            <div className="d2-rise-d2 mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/admission"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-7 text-sm font-extrabold text-emerald-950 shadow-xl shadow-amber-500/20 transition hover:brightness-105 sm:text-base"
              >
                Apply for Admission <FiArrowRight />
              </Link>
              <Link
                href="/courses"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-emerald-950"
              >
                <FiBookOpen /> Explore Programmes
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-900/40 px-5 text-sm font-bold text-emerald-100 transition hover:bg-emerald-800/60"
              >
                <FiUser /> Student Login
              </Link>
            </div>

            {/* QUICK TRUST METRICS */}
            <div className="mt-8 grid grid-cols-3 gap-2.5 border-t border-white/10 pt-6 sm:gap-4">
              {[
                { val: "60+", lbl: "Active Students" },
                { val: "4+", lbl: "Expert Asatizah" },
                { val: "100%", lbl: "Deeni & Modern" },
              ].map((m) => (
                <div key={m.lbl} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-center sm:px-4">
                  <p className="text-xl font-extrabold text-amber-300 sm:text-2xl">{m.val}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-emerald-100/80 sm:text-xs">{m.lbl}</p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: UNOBSTRUCTED FRAMED CAMPUS PHOTO SHOWCASE */}
          <div className="min-w-0 lg:col-span-6">
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-emerald-950/60 p-2.5 shadow-2xl backdrop-blur-xl sm:rounded-[34px] sm:p-3.5">
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[22px] bg-emerald-900 sm:rounded-[26px]">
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
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 sm:bottom-4 sm:left-4 sm:right-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                    <FiMapPin className="text-amber-300" /> Bijol, Katihar, Bihar
                  </span>
                  <a
                    href="#gallery"
                    className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-emerald-950 shadow hover:bg-white"
                  >
                    Campus Tour <FiArrowUpRight />
                  </a>
                </div>
              </div>

              {/* BOTTOM INFO BAR INSIDE FRAME */}
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-3 sm:gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Academic Tracks</p>
                  <p className="mt-0.5 truncate text-xs font-bold text-white sm:text-sm">
                    Nazrah · Hifz · Darse Nizami
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Quranic Motto</p>
                  <p className="font-arabic mt-0.5 truncate text-sm font-bold text-amber-200" dir="rtl">
                    رَبِّ زِدْنِي عِلْمًا
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE NOTICE MARQUEE STRIP */}
      {notices.length > 0 && (
        <div className="overflow-hidden border-y border-emerald-900/10 bg-emerald-950 py-2.5 text-white">
          <div className="d2-marquee-track items-center gap-8 px-4">
            {[...notices, ...notices].map((n, idx) => (
              <button
                key={`${n.id}-${idx}`}
                type="button"
                onClick={() => setSelectedNotice(n)}
                className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-emerald-100 hover:text-amber-300 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  <FiBell /> {n.important ? "IMPORTANT" : "NOTICE"}
                </span>
                <span>{n.title}</span>
                <span className="text-emerald-400">· {fmtDate(n.notice_date)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BENTO FACILITIES & ABOUT */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* ABOUT IMAGE CARD */}
          {aboutMedia.is_visible && aboutMedia.image_url && (
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
              <img
                src={aboutMedia.image_url}
                alt={aboutMedia.alt_text || "About Madrasa"}
                className="h-64 w-full object-cover sm:h-80 lg:h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/85 via-emerald-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                  <FiCheckCircle /> Trusted Since Foundation
                </span>
                <p className="mt-2 text-lg font-extrabold sm:text-xl">
                  Peaceful Islamic &amp; Academic Environment
                </p>
              </div>
            </div>
          )}

          {/* ABOUT TEXT + 4 FACILITY CARDS */}
          <div className={`flex flex-col justify-between gap-5 ${aboutMedia.is_visible && aboutMedia.image_url ? "lg:col-span-7" : "lg:col-span-12"}`}>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
                About Our Madrasa
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                {aboutMedia.title || "Excellence in Islamic & Modern Education"}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
                {aboutMedia.subtitle ||
                  "Madrasa Majmaul Bahrain Bijol is dedicated to nurturing students with strong Iman, noble akhlaq, and quality academic knowledge so they succeed with dignity in both Deen and Dunya."}
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/admission"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 sm:text-sm"
                >
                  Apply Now <FiArrowRight />
                </Link>
                <a
                  href="#courses"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 sm:text-sm"
                >
                  View Curriculum
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {FACILITIES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md sm:p-5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">
                        <Icon />
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">{f.title}</h3>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-600 sm:text-[13px]">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* NOTICE BOARD SECTION */}
      <section id="notices" className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
                <FiBell /> Official Circulars
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                Notice Board
              </h2>
            </div>
            <p className="text-xs font-medium text-slate-500 sm:text-sm">
              Tap any notice to open the complete circular &amp; attachment
            </p>
          </div>

          {notices.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
              No published notices right now. Check back soon for exam &amp; admission announcements.
            </div>
          ) : (
            <div className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
              {notices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="group flex w-[82vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-slate-200 bg-[#F9FBF9] text-left transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl md:w-auto"
                >
                  {n.image_url && (
                    <div className="h-44 w-full overflow-hidden bg-slate-100">
                      <img
                        src={n.image_url}
                        alt={n.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                        <FiCalendar /> {fmtDate(n.notice_date)}
                      </span>
                      {n.important && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                          <FiStar /> Important
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-extrabold text-slate-900 sm:text-lg">
                      {n.title}
                    </h3>
                    {n.description && (
                      <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-slate-600 sm:text-sm">
                        {n.description}
                      </p>
                    )}
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                      Read Full Notice <FiArrowRight className="transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* COURSES SECTION */}
      <section id="courses" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
              <FiLayers /> Academic Programmes
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
              Courses We Offer
            </h2>
          </div>
          <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-800 hover:underline">
            Explore All Courses <FiArrowRight />
          </Link>
        </div>

        <div className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
          {courses.map((c, idx) => (
            <article
              key={c.id}
              className="group flex w-[82vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-400 hover:shadow-xl md:w-auto"
            >
              {c.image_url ? (
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={c.image_url}
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              ) : (
                <div className="flex h-24 items-center justify-between bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 px-5 text-white">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-xl backdrop-blur-sm">
                    <FiBookOpen />
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-300">0{idx + 1}</span>
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-extrabold text-slate-900 sm:text-xl">{c.name}</h3>
                <p className="mt-2 flex-1 text-xs leading-6 text-slate-600 sm:text-sm">
                  {c.description || "Structured Islamic and academic instruction with continuous mentorship."}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                    <FiClock /> {c.duration || "Regular"}
                  </span>
                  <Link
                    href="/admission"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:text-emerald-600"
                  >
                    Enroll <FiArrowUpRight />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* TOPPERS PODIUM (WHEN PUBLISHED) */}
      {toppers.length > 0 && (
        <section id="toppers" className="bg-gradient-to-br from-emerald-950 via-[#072B1F] to-slate-950 py-14 text-white sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.24em] text-amber-300">
                <FiAward /> Academic Honours
              </p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Our Shining Toppers</h2>
            </div>

            <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
              {toppers.map((tp) => (
                <article
                  key={tp.id}
                  className="w-[75vw] shrink-0 snap-start overflow-hidden rounded-3xl border border-amber-300/25 bg-white/5 p-3 backdrop-blur-md sm:w-auto"
                >
                  <div className="relative aspect-[4/4] w-full overflow-hidden rounded-2xl bg-emerald-900">
                    {tp.photo_url ? (
                      <img src={tp.photo_url} alt={tp.student_name} className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-5xl text-amber-300">
                        <FiAward />
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-amber-400 to-amber-300 px-3 py-1 text-xs font-black text-emerald-950 shadow">
                      Rank {tp.rank}
                    </span>
                  </div>
                  <div className="p-3 pt-4 text-center">
                    <h3 className="text-lg font-extrabold text-white">{tp.student_name}</h3>
                    {tp.course && <p className="mt-1 text-xs font-bold text-amber-300">{tp.course}</p>}
                    {tp.description && <p className="mt-2 line-clamp-2 text-xs text-emerald-100/75">{tp.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ASATIZAH / FACULTY */}
      {teachers.length > 0 && (
        <section id="teachers" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
                <FiUsers /> Faculty &amp; Mentors
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                Meet Our Asatizah
              </h2>
            </div>
            <p className="text-xs text-slate-500 sm:text-sm">Dedicated scholars guiding every student</p>
          </div>

          <div className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
            {teachers.map((t) => (
              <article
                key={t.id}
                className="group w-[72vw] shrink-0 snap-start overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl sm:w-auto"
              >
                <div className="relative aspect-[4/4.4] w-full overflow-hidden bg-slate-100">
                  {t.image_url ? (
                    <img
                      src={t.image_url}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-5xl text-slate-300">
                      <FiUser />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-950/90 via-emerald-950/40 to-transparent p-4 text-white">
                    <span className="inline-block rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-950">
                      {t.subject}
                    </span>
                    <h3 className="mt-1.5 text-base font-extrabold leading-snug">{t.name}</h3>
                  </div>
                </div>
                {t.short_details && (
                  <div className="p-4">
                    <p className="line-clamp-2 text-xs leading-5 text-slate-600">{t.short_details}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* INTERACTIVE CAMPUS GALLERY SHOWCASE */}
      <section id="gallery" className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
                Visual Tour
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                Campus Gallery
              </h2>
            </div>

            {categories.length > 2 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setActiveGalleryIdx(0);
                      setLightboxIdx(null);
                    }}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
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
            <div className="mt-7 grid gap-5 lg:grid-cols-12">
              {/* SPOTLIGHT STAGE */}
              <div className="lg:col-span-8">
                <button
                  type="button"
                  onClick={() => setLightboxIdx(safeGalleryIdx)}
                  className="group relative block aspect-[16/10] w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 text-left shadow-lg"
                >
                  <img
                    src={featuredGallery.image_url}
                    alt={featuredGallery.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-7">
                    <div>
                      {featuredGallery.category && (
                        <span className="rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950">
                          {featuredGallery.category}
                        </span>
                      )}
                      <h3 className="mt-2 text-xl font-extrabold sm:text-2xl">{featuredGallery.title}</h3>
                      {featuredGallery.description && (
                        <p className="mt-1 text-xs text-slate-200 sm:text-sm">{featuredGallery.description}</p>
                      )}
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
                      <FiMaximize2 />
                    </span>
                  </div>
                </button>
              </div>

              {/* FILMSTRIP THUMBNAILS (SWIPEABLE ON MOBILE, LIST ON DESKTOP) */}
              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 lg:col-span-4 lg:max-h-[450px] lg:flex-col lg:overflow-y-auto">
                {filteredGallery.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={`flex w-56 shrink-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition lg:w-full ${
                      safeGalleryIdx === idx
                        ? "border-emerald-600 bg-emerald-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <img
                      src={g.image_url}
                      alt={g.title}
                      className="h-16 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        {g.category || "Campus"}
                      </p>
                      <p className="truncate text-sm font-extrabold text-slate-900">{g.title}</p>
                      <p className="line-clamp-1 text-[11px] text-slate-500">{g.description || "View photo"}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* INTERACTIVE ADMISSION STEPS + TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-6 text-white shadow-2xl sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-300">
                Admissions 2026–27
              </p>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-4xl">
                Interactive Admission Guide
              </h2>
            </div>
            <Link
              href="/admission"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-emerald-950 shadow-lg hover:bg-amber-300"
            >
              Start Application <FiArrowRight />
            </Link>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ADMISSION_STEPS.map((st, idx) => (
              <button
                key={st.no}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`rounded-2xl border p-5 text-left transition ${
                  activeStep === idx
                    ? "border-amber-300 bg-white/15 shadow-lg"
                    : "border-white/15 bg-white/5 hover:bg-white/10"
                }`}
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-xs font-black text-emerald-950">
                  {st.no}
                </span>
                <h3 className="mt-3 text-base font-extrabold text-white">{st.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-emerald-100/80">{st.detail}</p>
              </button>
            ))}
          </div>
        </div>

        {/* TESTIMONIALS */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <div key={r.role} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex gap-1 text-amber-500">
                {[0, 1, 2, 3, 4].map((n) => (
                  <FiStar key={n} className="fill-amber-400 text-sm" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">“{r.quote}”</p>
              <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                {r.role}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT & MAP */}
      <section id="contact" className="mx-auto max-w-7xl overflow-hidden px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          <div className="min-w-0 overflow-hidden rounded-3xl bg-emerald-950 p-6 text-white shadow-xl sm:p-8 lg:col-span-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-300">
              Contact Madrasa Office
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">We Are Ready To Assist You</h2>
            <p className="mt-2 text-xs leading-6 text-emerald-100/80 sm:text-sm">
              Village Bijol, Post Madhepur, P.S. Telta, District Katihar, Bihar – 854317
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <a href="tel:+919076699707" className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/10 p-3.5 hover:bg-white/15">
                <FiPhone className="shrink-0 text-amber-300" />
                <span className="truncate font-bold">+91 9076699707</span>
              </a>
              <a href="tel:+917050715178" className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/10 p-3.5 hover:bg-white/15">
                <FiPhone className="shrink-0 text-amber-300" />
                <span className="truncate font-bold">+91 7050715178</span>
              </a>
              <a
                href="https://wa.me/917050715178"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-3 rounded-2xl bg-green-600/25 p-3.5 ring-1 ring-green-400/30 hover:bg-green-600/35"
              >
                <FaWhatsapp className="shrink-0 text-lg text-green-400" />
                <span className="truncate font-bold">Chat on WhatsApp</span>
              </a>
              <a href="mailto:madrasamajmaulbahrainbijol@gmail.com" className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/10 p-3.5 hover:bg-white/15">
                <FiMail className="shrink-0 text-amber-300" />
                <span className="min-w-0 break-all text-xs font-semibold sm:text-sm">
                  madrasamajmaulbahrainbijol@gmail.com
                </span>
              </a>
              <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/10 p-3.5">
                <FiClock className="shrink-0 text-amber-300" />
                <span className="text-xs font-semibold sm:text-sm">Sat – Thu · 07:00 AM – 04:00 PM</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={submitEnquiry}
            className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7"
          >
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
              Online Enquiry
            </p>
            <h3 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Send Us A Message
            </h3>

            {sentMsg && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
                {sentMsg}
              </div>
            )}
            {errMsg && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                {errMsg}
              </div>
            )}

            <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
              <input
                value={enquiry.name}
                onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                placeholder="Your Full Name *"
                required
                className="w-full min-w-0 rounded-2xl border border-slate-300 px-4 py-3.5 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
              <input
                value={enquiry.mobile}
                onChange={(e) => setEnquiry({ ...enquiry, mobile: e.target.value })}
                placeholder="Mobile Number *"
                inputMode="numeric"
                required
                className="w-full min-w-0 rounded-2xl border border-slate-300 px-4 py-3.5 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <input
              value={enquiry.subject}
              onChange={(e) => setEnquiry({ ...enquiry, subject: e.target.value })}
              placeholder="Subject *"
              required
              className="mt-4 w-full min-w-0 rounded-2xl border border-slate-300 px-4 py-3.5 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
            <textarea
              rows={4}
              value={enquiry.message}
              onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
              placeholder="Write your enquiry here *"
              required
              className="mt-4 w-full min-w-0 resize-none rounded-2xl border border-slate-300 px-4 py-3.5 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              disabled={sending}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-7 py-4 text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto sm:text-base"
            >
              {sending ? "Submitting..." : "Submit Enquiry"} <FiArrowRight />
            </button>
          </form>
        </div>

        {/* MAP */}
        <div className="mt-7 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-[280px] w-full sm:h-[360px]">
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
