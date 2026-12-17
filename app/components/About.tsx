"use client";

import Link from "next/link";
import { FiArrowRight, FiAward, FiBook, FiShield, FiUsers } from "react-icons/fi";
import { useSiteMedia } from "./SiteMediaProvider";

const STATS = [
  { value: "60+", label: "Enrolled Students", icon: FiUsers },
  { value: "4+", label: "Dedicated Asatizah", icon: FiAward },
  { value: "Deeni & Modern", label: "Balanced Curriculum", icon: FiBook },
  { value: "100%", label: "Islamic Tarbiyat", icon: FiShield },
];

export default function About() {
  const { media } = useSiteMedia();
  const about = media.about;
  const showImage = about.is_visible && Boolean(about.image_url);

  return (
    <section id="about" className="relative overflow-hidden bg-[#fcfcf9] py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* SECTION HEADER */}
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            About Our Institution
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Madrasa Majmaul Bahrain Bijol
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
        </div>

        {/* MAIN CONTENT */}
        <div className={`mt-10 grid items-center gap-8 sm:mt-14 sm:gap-12 ${showImage ? "lg:grid-cols-2" : "mx-auto max-w-4xl"}`}>
          {showImage && (
            <div className="relative">
              <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-emerald-100 via-amber-50 to-emerald-50 blur-sm sm:-inset-3" />
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-emerald-100 bg-slate-100 shadow-xl sm:aspect-[5/4]">
                <img
                  src={about.image_url!}
                  alt={about.alt_text || "About Madrasa Majmaul Bahrain Bijol"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-950/85 via-emerald-950/35 to-transparent p-5 text-white">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                    Bijol • Katihar • Bihar
                  </p>
                  <p className="mt-0.5 text-sm font-bold sm:text-base">
                    Tarbiyat, Knowledge &amp; Character
                  </p>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
              {about.title || "Excellence in Islamic & Modern Education"}
            </h3>

            <p className="mt-4 text-base leading-7 text-slate-600 sm:mt-5 sm:text-lg sm:leading-8">
              {about.subtitle ||
                "Madrasa Majmaul Bahrain Bijol is committed to providing authentic Islamic education along with modern academic knowledge. Our mission is to nurture students with strong Iman, noble character, and practical skills."}
            </p>

            <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              We believe true education goes beyond textbooks — shaping discipline, sincerity,
              respect for elders, leadership, and lifelong service to humanity.
            </p>

            {/* STATS */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4">
              {STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md sm:p-5"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">
                      <Icon />
                    </div>
                    <h4 className="mt-3 text-xl font-extrabold text-emerald-900 sm:text-2xl">
                      {stat.value}
                    </h4>
                    <p className="mt-0.5 text-xs font-semibold text-slate-600 sm:text-sm">
                      {stat.label}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/admission"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700"
              >
                Start Admission <FiArrowRight />
              </Link>
              <Link
                href="/#contact"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3.5 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50"
              >
                Visit Campus
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
