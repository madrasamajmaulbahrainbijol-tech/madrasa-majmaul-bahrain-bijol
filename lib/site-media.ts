import { supabase } from "@/lib/supabase/client";

export type SiteMediaSlotKey = "logo" | "hero" | "about";

export type SiteMediaItem = {
  id?: string;
  slot_key: SiteMediaSlotKey | string;
  label: string;
  title: string | null;
  subtitle: string | null;
  alt_text: string | null;
  image_url: string | null;
  is_visible: boolean;
  updated_at?: string;
};

export type GalleryItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string;
  display_order: number;
  active: boolean;
  created_at?: string;
  updated_at?: string;
  isFallback?: boolean;
};

export const SITE_MEDIA_BUCKET = "site-media";

export const DEFAULT_RESULTS_HERO_CTA: SiteMediaItem = {
  slot_key: "results_hero_cta",
  label: "Home Hero Check Results Button",
  title: "Check Results",
  subtitle: "Latest Madrasa examination results are available online.",
  alt_text: "Controls whether Check Results button appears in home hero",
  image_url: null,
  is_visible: false,
};

export const DEFAULT_SITE_MEDIA: Record<SiteMediaSlotKey, SiteMediaItem> = {
  logo: {
    slot_key: "logo",
    label: "Official Madrasa Logo",
    title: "Madrasa Majmaul Bahrain Bijol",
    subtitle: "Bijol, Katihar, Bihar",
    alt_text: "Madrasa Majmaul Bahrain Bijol official logo",
    image_url: "/mmbb-logo.svg",
    is_visible: true,
  },
  hero: {
    slot_key: "hero",
    label: "Home Hero Banner",
    title: "Madrasa Majmaul Bahrain Bijol",
    subtitle:
      "Authentic Islamic Education & Modern Academic Excellence in a Peaceful, Disciplined Environment.",
    alt_text: "Madrasa Majmaul Bahrain Bijol Campus",
    image_url: "/hero.jpg",
    is_visible: true,
  },
  about: {
    slot_key: "about",
    label: "About Section Image",
    title: "Excellence in Islamic & Modern Education",
    subtitle:
      "Nurturing strong Islamic values, noble character, and modern academic competence.",
    alt_text: "About Madrasa Majmaul Bahrain Bijol",
    image_url: "/about.jpg",
    is_visible: true,
  },
};

export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "default-campus",
    title: "Campus",
    description: "Peaceful green campus of Madrasa Majmaul Bahrain Bijol.",
    category: "Campus",
    image_url: "/campus.jpg",
    display_order: 1,
    active: true,
    isFallback: true,
  },
  {
    id: "default-classroom",
    title: "Classroom",
    description: "Focused and disciplined classrooms for Islamic and modern studies.",
    category: "Academics",
    image_url: "/classroom.jpg",
    display_order: 2,
    active: true,
    isFallback: true,
  },
  {
    id: "default-students",
    title: "Students",
    description: "Dedicated students learning with sincerity and discipline.",
    category: "Student Life",
    image_url: "/students.jpg",
    display_order: 3,
    active: true,
    isFallback: true,
  },
  {
    id: "default-library",
    title: "Library",
    description: "Rich collection of Islamic sciences and academic reference books.",
    category: "Facilities",
    image_url: "/library.jpg",
    display_order: 4,
    active: true,
    isFallback: true,
  },
  {
    id: "default-prayer-hall",
    title: "Prayer Hall",
    description: "Serene Masjid and prayer hall for daily Salah and spiritual growth.",
    category: "Masjid",
    image_url: "/prayer-hall.jpg",
    display_order: 5,
    active: true,
    isFallback: true,
  },
  {
    id: "default-annual-program",
    title: "Annual Program",
    description: "Annual educational programmes, competitions, and community gatherings.",
    category: "Events",
    image_url: "/annual-program.jpg",
    display_order: 6,
    active: true,
    isFallback: true,
  },
];

export const SITE_MEDIA_SETUP_SQL = `-- Run this once in Supabase SQL Editor if site_media or gallery_items is missing
create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  slot_key text not null unique,
  label text not null,
  title text,
  subtitle text,
  alt_text text,
  image_url text,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text default 'Campus',
  image_url text not null,
  display_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_media enable row level security;
alter table public.gallery_items enable row level security;

drop policy if exists "Public can view site media" on public.site_media;
create policy "Public can view site media" on public.site_media for select to anon, authenticated using (true);
drop policy if exists "Admins can manage site media" on public.site_media;
create policy "Admins can manage site media" on public.site_media for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can view gallery items" on public.gallery_items;
create policy "Public can view gallery items" on public.gallery_items for select to anon, authenticated using (true);
drop policy if exists "Admins can manage gallery items" on public.gallery_items;
create policy "Admins can manage gallery items" on public.gallery_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('site-media', 'site-media', true) on conflict (id) do update set public = true;
drop policy if exists "Public can read site-media bucket" on storage.objects;
create policy "Public can read site-media bucket" on storage.objects for select to anon, authenticated using (bucket_id = 'site-media');
drop policy if exists "Admins can upload to site-media bucket" on storage.objects;
create policy "Admins can upload to site-media bucket" on storage.objects for insert to authenticated with check (bucket_id = 'site-media' and public.is_admin());
drop policy if exists "Admins can update site-media bucket" on storage.objects;
create policy "Admins can update site-media bucket" on storage.objects for update to authenticated using (bucket_id = 'site-media' and public.is_admin()) with check (bucket_id = 'site-media' and public.is_admin());
drop policy if exists "Admins can delete from site-media bucket" on storage.objects;
create policy "Admins can delete from site-media bucket" on storage.objects for delete to authenticated using (bucket_id = 'site-media' and public.is_admin());`;

export function sanitizeImageFile(file: File | null, maxMb = 5) {
  if (!file) throw new Error("Please select an image file.");
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (JPG, PNG, WebP, SVG or GIF).");
  }
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`Image size must be under ${maxMb} MB.`);
  }
}

export async function uploadManagedImage(
  bucket: string,
  folder: string,
  file: File,
  maxMb = 5
): Promise<string> {
  sanitizeImageFile(file, maxMb);
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
  const filePath = cleanFolder ? `${cleanFolder}/${unique}` : unique;

  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || "image/jpeg",
  });

  if (error) {
    throw new Error(error.message || `Upload failed for ${bucket}.`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Uploaded image URL could not be generated.");
  }
  return data.publicUrl;
}

export async function removeManagedImageByUrl(
  bucket: string,
  imageUrl: string | null | undefined
): Promise<void> {
  if (!imageUrl) return;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return;
  const filePath = decodeURIComponent(imageUrl.slice(idx + marker.length).split("?")[0]);
  if (!filePath) return;
  const { error } = await supabase.storage.from(bucket).remove([filePath]);
  if (error) {
    console.warn(`Could not remove ${filePath} from ${bucket}:`, error.message);
  }
}

export async function fetchSiteMediaMap(): Promise<{
  media: Record<SiteMediaSlotKey, SiteMediaItem>;
  resultsHeroCta: SiteMediaItem;
  tableReady: boolean;
}> {
  const fallback: Record<SiteMediaSlotKey, SiteMediaItem> = {
    logo: { ...DEFAULT_SITE_MEDIA.logo },
    hero: { ...DEFAULT_SITE_MEDIA.hero },
    about: { ...DEFAULT_SITE_MEDIA.about },
  };
  const fallbackCta: SiteMediaItem = { ...DEFAULT_RESULTS_HERO_CTA };

  try {
    const { data, error } = await supabase
      .from("site_media")
      .select("id,slot_key,label,title,subtitle,alt_text,image_url,is_visible,updated_at");

    if (error || !data) {
      return { media: fallback, resultsHeroCta: fallbackCta, tableReady: false };
    }

    const merged = { ...fallback };
    let ctaItem = fallbackCta;
    for (const row of data as SiteMediaItem[]) {
      if (row.slot_key === "logo" || row.slot_key === "hero" || row.slot_key === "about") {
        merged[row.slot_key] = row;
      } else if (row.slot_key === "results_hero_cta") {
        ctaItem = row;
      }
    }
    return { media: merged, resultsHeroCta: ctaItem, tableReady: true };
  } catch {
    return { media: fallback, resultsHeroCta: fallbackCta, tableReady: false };
  }
}

export async function fetchGalleryItems(activeOnly = true): Promise<{
  items: GalleryItem[];
  tableReady: boolean;
}> {
  try {
    let query = supabase
      .from("gallery_items")
      .select("id,title,description,category,image_url,display_order,active,created_at,updated_at")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (activeOnly) {
      query = query.eq("active", true);
    }

    const { data, error } = await query;
    if (error) {
      return { items: DEFAULT_GALLERY_ITEMS, tableReady: false };
    }

    const rows = (data || []) as GalleryItem[];
    if (!rows.length && activeOnly) {
      // Check if table is completely unseeded vs admin hid all items
      const { count } = await supabase
        .from("gallery_items")
        .select("id", { count: "exact", head: true });
      if (!count) {
        return { items: DEFAULT_GALLERY_ITEMS, tableReady: true };
      }
    }

    return { items: rows, tableReady: true };
  } catch {
    return { items: DEFAULT_GALLERY_ITEMS, tableReady: false };
  }
}

export function applySiteLogoCssVar(logoUrl: string | null | undefined) {
  if (typeof document === "undefined") return;
  const effective = logoUrl && logoUrl.trim() ? logoUrl.trim() : "/mmbb-logo.svg";
  document.documentElement.style.setProperty("--mmbb-logo-url", `url("${effective}")`);
}

export type ImageUploadSpecKey =
  | "logo"
  | "hero"
  | "about"
  | "course"
  | "notice"
  | "teacher"
  | "topper"
  | "gallery"
  | "donate"
  | "student_photo"
  | "student_document";

export type ImageUploadSpec = {
  size: string;
  ratio: string;
  formats: string;
  tip: string;
};

export const IMAGE_UPLOAD_SPECS: Record<ImageUploadSpecKey, ImageUploadSpec> = {
  logo: {
    size: "512 × 512 px",
    ratio: "1:1 Square",
    formats: "PNG / SVG · < 5 MB",
    tip: "Keep slight padding around edges so round & square badges never clip text.",
  },
  hero: {
    size: "1600 × 1000 px",
    ratio: "16:10 Landscape",
    formats: "JPG / WebP · 150–600 KB",
    tip: "Horizontal building photo centered well; avoid tall portrait photos.",
  },
  about: {
    size: "1200 × 900 px",
    ratio: "4:3 Landscape",
    formats: "JPG / WebP · 150–500 KB",
    tip: "Keep main scene in the center/upper half (badge sits along bottom edge).",
  },
  course: {
    size: "900 × 600 px",
    ratio: "3:2 Landscape",
    formats: "JPG / WebP · < 5 MB",
    tip: "Center the subject so both the home banner and /courses icon crop cleanly.",
  },
  notice: {
    size: "1200 × 800 px",
    ratio: "3:2 / 16:10 Landscape",
    formats: "JPG / PNG / WebP · < 5 MB",
    tip: "Keep heading centered for the card thumbnail; full circular opens cleanly on tap.",
  },
  teacher: {
    size: "800 × 800 px (or 900 × 750 px)",
    ratio: "1:1 / 4:3 Portrait",
    formats: "JPG / WebP · < 5 MB",
    tip: "Frame head & shoulders in top half; leave a little space below for the subject tag.",
  },
  topper: {
    size: "800 × 800 px",
    ratio: "1:1 Square",
    formats: "JPG / WebP · < 5 MB",
    tip: "Leave small margin above head so the Rank badge stays clear of the face.",
  },
  gallery: {
    size: "1440 × 900 px",
    ratio: "16:10 Landscape",
    formats: "JPG / WebP · 150–600 KB",
    tip: "Always upload horizontal landscape photos so spotlight & thumbnails match.",
  },
  donate: {
    size: "800 × 800 px",
    ratio: "1:1 Square",
    formats: "PNG / JPG · < 5 MB",
    tip: "High-contrast QR with a clean white border so every scanner reads it reliably.",
  },
  student_photo: {
    size: "600 × 800 px (or 600 × 600 px)",
    ratio: "3:4 / 1:1 Portrait",
    formats: "JPG / PNG / WebP · < 5 MB",
    tip: "Clear passport headshot on plain background (shown on profile & ID card).",
  },
  student_document: {
    size: "~1200 px wide",
    ratio: "Full Page Scan",
    formats: "JPG / PNG / WebP / PDF · < 5 MB",
    tip: "Keep text, photo, and ID numbers crisp and readable.",
  },
};
