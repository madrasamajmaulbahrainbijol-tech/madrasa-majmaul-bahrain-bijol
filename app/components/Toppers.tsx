"use client";

import { useEffect, useState } from "react";
import { FiAward } from "react-icons/fi";
import { supabase } from "../lib/supabase";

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

export default function Toppers() {
  const [items, setItems] = useState<Topper[]>([]);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("toppers")
        .select("id,student_name,rank,description,photo_url,exam_name,exam_date,course")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (!error) setItems((data || []) as Topper[]);
    }
    load();
  }, []);

  if (!items.length) return null;

  return (
    <section
      id="toppers"
      className="relative overflow-hidden bg-gradient-to-b from-amber-50/70 via-[#fcfcf9] to-emerald-50/40 py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.26em] text-amber-700 sm:text-sm">
            <FiAward /> Academic Excellence
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Our Toppers
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-amber-500 to-emerald-700" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            Celebrating the dedicated students whose hard work and sincerity have brought honour to Madrasa Majmaul Bahrain Bijol.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="group relative overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-xl"
            >
              <div className="h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-700" />
              <div className="relative flex aspect-[4/3.6] items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-3">
                {item.photo_url ? (
                  <img
                    src={item.photo_url}
                    alt={item.student_name}
                    loading="lazy"
                    className="h-full w-full rounded-2xl object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-2xl bg-white/80 text-5xl text-amber-500">
                    <FiAward />
                  </div>
                )}
              </div>
              <div className="px-5 pb-5 pt-0">
                <div className="-mt-5 flex justify-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full border-4 border-white bg-gradient-to-r from-amber-600 to-amber-500 px-4 py-1.5 text-xs font-black text-white shadow-md">
                    <FiAward /> Rank {item.rank}
                  </div>
                </div>
                <h3 className="mt-3 text-center text-lg font-extrabold text-slate-900">
                  {item.student_name}
                </h3>
                {item.description && (
                  <p className="mt-2 text-center text-xs leading-5 text-slate-600 sm:text-sm">
                    {item.description}
                  </p>
                )}
                {(item.exam_name || item.course || item.exam_date) && (
                  <div className="mt-4 space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs text-slate-600">
                    {item.exam_name && (
                      <p>
                        <span className="font-bold text-slate-800">Exam:</span> {item.exam_name}
                      </p>
                    )}
                    {item.course && (
                      <p>
                        <span className="font-bold text-slate-800">Course:</span> {item.course}
                      </p>
                    )}
                    {item.exam_date && (
                      <p>
                        <span className="font-bold text-slate-800">Date:</span>{" "}
                        {new Date(`${item.exam_date}T00:00:00`).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
