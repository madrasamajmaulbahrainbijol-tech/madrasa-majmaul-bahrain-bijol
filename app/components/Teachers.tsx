"use client";

import { useEffect, useState } from "react";
import { FiUser } from "react-icons/fi";
import { supabase } from "@/lib/supabase";

type Teacher = {
  id: string;
  name: string;
  subject: string;
  image_url: string | null;
  short_details: string | null;
  display_order: number;
  active: boolean;
};

export default function Teachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadTeachers() {
      try {
        const { data, error } = await supabase
          .from("teachers")
          .select("id, name, subject, image_url, short_details, display_order, active")
          .eq("active", true)
          .order("display_order", { ascending: true })
          .order("created_at", { ascending: true });

        if (!active) return;
        if (error) {
          setTeachers([]);
          return;
        }
        setTeachers(data || []);
      } catch {
        if (active) setTeachers([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadTeachers();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="teachers" className="bg-gradient-to-b from-[#fcfcf9] via-[#f4f7f4] to-[#fcfcf9] py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            Our Faculty
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Meet Our Teachers
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            Our experienced Asatizah and educators are dedicated to nurturing Islamic values alongside strong academic growth.
          </p>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center py-10">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />
          </div>
        ) : teachers.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">
              <FiUser />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900">
              Our teachers will be displayed here
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Faculty profiles are currently being updated.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {teachers.map((teacher) => (
              <article
                key={teacher.id}
                className="group overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl"
              >
                <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-2xl bg-emerald-50">
                  {teacher.image_url ? (
                    <img
                      src={teacher.image_url}
                      alt={teacher.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-5xl text-emerald-700/40">
                      <FiUser />
                    </div>
                  )}
                </div>

                <div className="px-1 pb-2 pt-5 text-center">
                  <h3 className="text-lg font-extrabold leading-snug text-slate-900">
                    {teacher.name}
                  </h3>
                  <div className="mx-auto my-3 h-0.5 w-12 rounded-full bg-amber-400" />
                  <p className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                    {teacher.subject}
                  </p>
                  {teacher.short_details && (
                    <p className="mt-3 text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">
                      {teacher.short_details}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
