"use client";

import Link from "next/link";
import { FiArrowRight, FiBookOpen, FiCheckCircle, FiUser } from "react-icons/fi";
import { useSiteMedia } from "./SiteMediaProvider";

const PILLARS = [
  { title: "Hifz & Nazrah", sub: "Tajweed & Qirat" },
  { title: "Darse Nizami", sub: "Authentic Islamic Sciences" },
  { title: "Modern Academics", sub: "English, Maths & Science" },
  { title: "Hostel & Masjid", sub: "Peaceful Residential Campus" },
];

export default function Hero() {
  const { media } = useSiteMedia();
  const hero = media.hero;
  const showImage = hero.is_visible && Boolean(hero.image_url);

  return (
    <section className="relative flex min-h-[92vh] w-full flex-col justify-between overflow-hidden bg-emerald-950 pt-20 sm:min-h-screen sm:pt-24">
      {/* BACKGROUND IMAGE OR ARCHITECTURAL BACKDROP */}
      {showImage ? (
        <img
          src={hero.image_url!}
          alt={hero.alt_text || "Madrasa Majmaul Bahrain Bijol"}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div className="islamic-pattern absolute inset-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900" />
      )}

      {/* DIRECTIONAL SCRIM FOR CRISP MOBILE CONTRAST */}
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-emerald-950/65 to-emerald-950/50" />
      <div className="islamic-pattern pointer-events-none absolute inset-0 opacity-35" />

      {/* MAIN CONTENT */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-300/35 bg-emerald-950/60 px-4 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200 sm:text-xs">
              Admissions Open • Session 2026–27
            </span>
          </div>

          <p className="font-arabic mt-5 text-2xl font-bold text-amber-300 sm:text-3xl md:text-4xl" dir="rtl">
            مدرسہ مجمع البحرین بیجول
          </p>

          <h1 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {hero.title || "Madrasa Majmaul Bahrain Bijol"}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-emerald-50/90 sm:mt-5 sm:text-lg sm:leading-8">
            {hero.subtitle ||
              "Authentic Islamic Education & Modern Academic Excellence in a Peaceful, Disciplined Environment."}
          </p>

          {/* CTA BUTTONS */}
          <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/admission"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 py-4 text-base font-extrabold text-emerald-950 shadow-xl shadow-emerald-950/40 transition hover:bg-emerald-400 sm:w-auto"
            >
              Apply for Admission <FiArrowRight />
            </Link>

            <Link
              href="/courses"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-7 py-4 text-base font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-emerald-950 sm:w-auto"
            >
              <FiBookOpen /> Explore Courses
            </Link>

            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/35 bg-emerald-950/50 px-6 py-4 text-base font-bold text-amber-200 backdrop-blur-md transition hover:bg-amber-300 hover:text-emerald-950 sm:w-auto"
            >
              <FiUser /> Student Portal
            </Link>
          </div>
        </div>
      </div>

      {/* BOTTOM HIGHLIGHTS BAR */}
      <div className="relative z-10 border-t border-white/10 bg-emerald-950/70 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-4 sm:gap-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 sm:px-4 sm:py-3"
            >
              <FiCheckCircle className="mt-0.5 shrink-0 text-base text-amber-300" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-white sm:text-sm">
                  {pillar.title}
                </p>
                <p className="truncate text-[11px] text-emerald-100/80 sm:text-xs">
                  {pillar.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
