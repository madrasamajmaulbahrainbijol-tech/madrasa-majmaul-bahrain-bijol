"use client";

import { useEffect, useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiMaximize2, FiX } from "react-icons/fi";
import { DEFAULT_GALLERY_ITEMS, fetchGalleryItems, GalleryItem } from "@/lib/site-media";

export default function Gallery() {
  const [items, setItems] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchGalleryItems(true).then(({ items: remoteItems }) => {
      if (!active) return;
      setItems(remoteItems);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.category?.trim()) set.add(item.category.trim());
    });
    return ["All", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return items;
    return items.filter((item) => (item.category || "").trim() === selectedCategory);
  }, [items, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filtered.length));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, filtered.length]);

  if (!items.length) return null;

  const activePhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <>
      <section id="gallery" className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* HEADING */}
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
              Our Gallery
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Campus Moments
            </h2>
            <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
              Explore our madrasa campus, classrooms, library, prayer hall, and annual gatherings.
            </p>
          </div>

          {/* CATEGORY FILTER CHIPS */}
          {categories.length > 2 && (
            <div className="mt-7 flex gap-2 overflow-x-auto pb-2 sm:justify-center">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setLightboxIndex(null);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    selectedCategory === cat
                      ? "bg-emerald-800 text-white shadow-md"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* GALLERY GRID */}
          <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            {filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 transition group-hover:opacity-80" />
                  {item.category && (
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-emerald-950/75 px-3 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-sm">
                      {item.category}
                    </span>
                  )}
                  <span className="absolute bottom-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md transition group-hover:scale-110">
                    <FiMaximize2 className="text-sm" />
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">
                    {item.description || "A glimpse of Madrasa Majmaul Bahrain Bijol."}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE LIGHTBOX */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-slate-900 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
              <div className="min-w-0 pr-3">
                <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  {activePhoto.category || "Gallery"} • {lightboxIndex + 1} / {filtered.length}
                </p>
                <h3 className="truncate text-base font-extrabold sm:text-lg">{activePhoto.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close photo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl text-white hover:bg-white/20"
              >
                <FiX />
              </button>
            </div>

            <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-black p-2 sm:p-4">
              <img
                src={activePhoto.image_url}
                alt={activePhoto.title}
                className="max-h-[65vh] w-auto max-w-full rounded-xl object-contain"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                    }
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-xl text-white backdrop-blur-sm hover:bg-black/80"
                  >
                    <FiChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-xl text-white backdrop-blur-sm hover:bg-black/80"
                  >
                    <FiChevronRight />
                  </button>
                </>
              )}
            </div>

            {activePhoto.description && (
              <div className="border-t border-white/10 px-4 py-3.5 text-sm text-slate-200 sm:px-6">
                {activePhoto.description}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
