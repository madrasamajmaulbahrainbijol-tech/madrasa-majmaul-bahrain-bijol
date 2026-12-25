// Context-aware local image fallbacks so no card displays raw emojis or icon boxes
// when an admin has not uploaded a custom photo yet.

export function resolveCourseImage(
  courseName: string | null | undefined,
  uploadedUrl?: string | null
): string {
  const cleanUrl = (uploadedUrl || "").trim();
  if (cleanUrl) return cleanUrl;

  const n = (courseName || "").toLowerCase();
  if (n.includes("hifz") || n.includes("quran") || n.includes("nazra") || n.includes("tajweed") || n.includes("qirat")) {
    return "/images/course-hifz.jpg";
  }
  if (
    n.includes("alim") ||
    n.includes("fazil") ||
    n.includes("dars") ||
    n.includes("arabi") ||
    n.includes("urdu") ||
    n.includes("fiqh") ||
    n.includes("hadith") ||
    n.includes("islamic")
  ) {
    return "/images/course-alimiyat.jpg";
  }
  if (n.includes("computer") || n.includes("digital") || n.includes("it")) {
    return "/images/course-modern.jpg";
  }
  if (n.includes("modern") || n.includes("english") || n.includes("math") || n.includes("science") || n.includes("school") || n.includes("primary")) {
    return "/images/course-modern.jpg";
  }
  return "/library.jpg";
}

export function resolveNoticeImage(uploadedUrl?: string | null): string {
  const cleanUrl = (uploadedUrl || "").trim();
  return cleanUrl || "/annual-program.jpg";
}

export const WHY_CHOOSE_US_ITEMS = [
  {
    title: "Islamic Values & Adab",
    desc: "Authentic Deeni foundation rooted in Quran, Sunnah, daily Salah, and disciplined tarbiyat.",
    image: "/images/course-hifz.jpg",
    badge: "Deeni Tarbiyat",
  },
  {
    title: "Qualified Asatizah",
    desc: "Experienced Islamic scholars and dedicated subject teachers guiding every student personally.",
    image: "/classroom.jpg",
    badge: "Expert Faculty",
  },
  {
    title: "Balanced Modern Academics",
    desc: "Deeni sciences thoughtfully paired with English, Mathematics, Science, and computer literacy.",
    image: "/images/course-modern.jpg",
    badge: "Dual Curriculum",
  },
  {
    title: "Safe Residential Campus",
    desc: "Clean, supervised, and peaceful campus environment tailored for focused study and character growth.",
    image: "/images/hostel-campus.jpg",
    badge: "Trusted Campus",
  },
] as const;

export const FACILITY_CARDS = [
  {
    title: "Grand Masjid",
    desc: "Five daily Salah & spiritual tarbiyat",
    image: "/prayer-hall.jpg",
  },
  {
    title: "Madrasa Library",
    desc: "Arabic sciences & academic books",
    image: "/library.jpg",
  },
  {
    title: "Computer & Modern Desk",
    desc: "Practical modern & digital skills",
    image: "/images/course-modern.jpg",
  },
  {
    title: "Safe Campus & Hostel",
    desc: "Peaceful supervised residence",
    image: "/images/hostel-campus.jpg",
  },
] as const;
