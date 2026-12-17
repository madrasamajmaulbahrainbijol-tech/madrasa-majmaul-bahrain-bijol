"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiArrowRight, FiBookOpen, FiClock } from "react-icons/fi";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  image_url: string | null;
};

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      const { data } = await supabase
        .from("courses")
        .select("id,name,description,duration,image_url")
        .eq("active", true)
        .order("created_at", { ascending: true })
        .limit(6);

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
    <section id="courses" className="bg-white py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            Academic Programs
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Courses We Offer
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            We provide authentic Islamic education alongside modern academic learning to prepare students for success in Deen and Dunya.
          </p>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center py-10">
            <div className="h-11 w-11 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />
          </div>
        ) : courses.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-emerald-100 bg-emerald-50/70 p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl text-emerald-700 shadow-sm">
              <FiBookOpen />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900">Courses will be updated soon</h3>
            <p className="mt-2 text-sm text-slate-600">
              Our current courses will appear here after they are published by the madrasa administration.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            {courses.map((course) => (
              <article
                key={course.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl"
              >
                {course.image_url ? (
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={course.image_url}
                      alt={course.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex h-24 items-center justify-between bg-gradient-to-r from-emerald-900 to-emerald-700 px-6 text-white">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
                      <FiBookOpen />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                      MMBB Programme
                    </span>
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="text-xl font-extrabold text-slate-900">{course.name}</h3>
                  <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-600 sm:text-[15px] sm:leading-7">
                    {course.description || "Detailed curriculum information is available from the madrasa office."}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                      <FiClock className="text-[11px]" /> {course.duration || "Regular"}
                    </span>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700"
                    >
                      Details <FiArrowRight />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {courses.length > 0 && (
          <div className="mt-10 text-center">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-800 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-700 sm:text-base"
            >
              View All Courses <FiArrowRight />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
