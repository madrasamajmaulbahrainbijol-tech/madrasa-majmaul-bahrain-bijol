"use client";

import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Link from "next/link";
import { FiArrowRight, FiClock } from "react-icons/fi";
import { supabase } from "@/lib/supabase";
import { resolveCourseImage, WHY_CHOOSE_US_ITEMS } from "@/lib/media-fallbacks";

type Course = {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  image_url: string | null;
};

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      const { data } = await supabase
        .from("courses")
        .select("id,name,description,duration,image_url")
        .eq("active", true)
        .order("created_at", { ascending: true });

      if (mounted) {
        setCourses((data || []) as Course[]);
        setLoading(false);
      }
    }

    loadCourses().catch(() => {
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <section className="relative flex min-h-[38vh] items-center justify-center overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-12 text-white sm:px-6 sm:py-16">
        <div className="d2-geo-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[600px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.18) 50%, transparent 75%)",
          }}
        />
        <div className="relative z-10 max-w-4xl text-center text-white">
          <p className="mb-2.5 text-xs font-extrabold uppercase tracking-[0.26em] text-amber-300 sm:text-sm">
            Our Courses
          </p>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
            Islamic &amp; Modern
            <br />
            <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
              Education Programs
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-emerald-100/85 sm:text-base sm:leading-7">
            Balanced education uniting authentic Islamic knowledge with modern academic subjects for a disciplined, confident future.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/admission"
              className="rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-7 py-3 text-sm font-extrabold text-emerald-950 shadow-xl shadow-amber-500/20 transition hover:brightness-105 sm:text-base"
            >
              Apply For Admission
            </Link>
            <Link
              href="/results"
              className="rounded-2xl border border-white/25 bg-white/10 px-7 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white hover:text-emerald-950 sm:text-base"
            >
              Check Results
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#F6F8F6] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-[0.26em] text-emerald-700">
              Academic Programs
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Courses We Offer
            </h2>
            <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          </div>

          {loading ? (
            <div className="mt-12 flex justify-center py-12">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
            </div>
          ) : courses.length === 0 ? (
            <div className="mx-auto mt-10 max-w-xl overflow-hidden rounded-3xl border border-emerald-900/10 bg-white text-center shadow-sm">
              <div className="h-44 w-full overflow-hidden">
                <img
                  src="/images/course-alimiyat.jpg"
                  alt="Madrasa Academic Programs"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Courses will be updated soon
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Our latest academic programs will appear here as soon as they are published.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-5">
              {courses.map((course, idx) => (
                <article
                  key={course.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-slate-100 sm:h-44">
                    <img
                      src={resolveCourseImage(course.name, course.image_url)}
                      alt={course.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-950/80 px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-300 backdrop-blur-xs">
                      0{idx + 1}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                    <h3 className="text-sm font-extrabold text-emerald-950 sm:text-lg">
                      {course.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 flex-1 text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">
                      {course.description ||
                        "Detailed curriculum combining authentic Islamic and modern academic instruction."}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                        <FiClock className="text-[11px]" /> {course.duration || "Regular"}
                      </span>
                      <Link
                        href="/admission"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:text-emerald-600"
                      >
                        Enroll <FiArrowRight />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* WHY CHOOSE US — REAL PHOTO CARDS */}
          <div className="mt-14">
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-[0.26em] text-emerald-700">
                Why Choose Us
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                Why Study With Us?
              </h2>
              <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
              {WHY_CHOOSE_US_ITEMS.map((item) => (
                <article
                  key={item.title}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-slate-100 sm:h-36">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-emerald-950 shadow">
                      {item.badge}
                    </span>
                  </div>
                  <div className="p-3.5 sm:p-4">
                    <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-slate-600 sm:text-[13px]">
                      {item.desc}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-14 rounded-3xl bg-gradient-to-r from-[#041D15] via-[#062B1F] to-[#0B4631] px-6 py-10 text-center text-white shadow-2xl sm:px-10 sm:py-12">
            <h2 className="text-2xl font-extrabold sm:text-4xl">
              Start Your Educational Journey Today
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-xs leading-6 text-emerald-100/85 sm:text-base sm:leading-7">
              Join Madrasa Majmaul Bahrain Bijol and receive authentic Islamic education, academic excellence, and character development in a peaceful environment.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/admission"
                className="rounded-xl bg-amber-400 px-7 py-3 text-sm font-black text-emerald-950 shadow-lg transition hover:brightness-105 sm:text-base"
              >
                Apply For Admission
              </Link>
              <Link
                href="/#contact"
                className="rounded-xl border border-white/40 bg-white/10 px-7 py-3 text-sm font-bold text-white transition hover:bg-white hover:text-emerald-950 sm:text-base"
              >
                Contact Office
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
