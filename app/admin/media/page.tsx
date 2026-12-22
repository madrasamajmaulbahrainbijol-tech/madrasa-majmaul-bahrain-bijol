"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiCheck,
  FiCopy,
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiImage,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiSave,
  FiSearch,
  FiTrash2,
  FiUpload,
  FiX,
} from "react-icons/fi";
import { supabase } from "@/lib/supabase/client";
import {
  applySiteLogoCssVar,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SITE_MEDIA,
  fetchGalleryItems,
  fetchSiteMediaMap,
  GalleryItem,
  removeManagedImageByUrl,
  SITE_MEDIA_BUCKET,
  SITE_MEDIA_SETUP_SQL,
  SiteMediaItem,
  SiteMediaSlotKey,
  uploadManagedImage,
} from "@/lib/site-media";
import ImageSizeHint from "@/components/admin/ImageSizeHint";

type TabKey = "brand" | "gallery" | "content" | "students";
type ContentSubFilter = "all" | "courses" | "teachers" | "toppers" | "notices" | "donate";

type CourseRow = { id: string; name: string; duration: string | null; image_url: string | null; active: boolean };
type TeacherRow = { id: string; name: string; subject: string; image_url: string | null; active: boolean };
type TopperRow = { id: string; student_name: string; rank: string; photo_url: string | null; active: boolean };
type NoticeRow = { id: string; title: string; notice_date: string | null; image_url: string | null; published: boolean };
type DonationRow = { id: string; account_holder: string | null; qr_code_url: string | null };
type StudentRow = {
  id: string;
  student_id: string | null;
  student_name: string;
  course: string | null;
  student_photo_url: string | null;
  signedUrl?: string;
};

const SLOT_ORDER: SiteMediaSlotKey[] = ["hero", "about", "logo"];

const emptyGalleryForm = {
  title: "",
  description: "",
  category: "Campus",
  display_order: "1",
  active: true,
};

export default function AdminMediaPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("brand");
  const [contentFilter, setContentFilter] = useState<ContentSubFilter>("all");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sqlCopied, setSqlCopied] = useState(false);

  const [mediaTableReady, setMediaTableReady] = useState(true);
  const [galleryTableReady, setGalleryTableReady] = useState(true);

  const [siteMedia, setSiteMedia] = useState<Record<SiteMediaSlotKey, SiteMediaItem>>({
    logo: { ...DEFAULT_SITE_MEDIA.logo },
    hero: { ...DEFAULT_SITE_MEDIA.hero },
    about: { ...DEFAULT_SITE_MEDIA.about },
  });

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const [galleryForm, setGalleryForm] = useState(emptyGalleryForm);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryPreview, setGalleryPreview] = useState("");

  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [toppers, setToppers] = useState<TopperRow[]>([]);
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [donation, setDonation] = useState<DonationRow | null>(null);

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [studentSearch, setStudentSearch] = useState("");

  const fetchMediaSnapshot = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { unauthenticated: true as const };
    }

    const [mediaRes, galleryRes, coursesQ, teachersQ, toppersQ, noticesQ, donationQ, studentsQ] =
      await Promise.all([
        fetchSiteMediaMap(),
        fetchGalleryItems(false),
        supabase.from("courses").select("id,name,duration,image_url,active").order("created_at", { ascending: false }),
        supabase.from("teachers").select("id,name,subject,image_url,active").order("display_order", { ascending: true }),
        supabase.from("toppers").select("id,student_name,rank,photo_url,active").order("created_at", { ascending: false }),
        supabase.from("notices").select("id,title,notice_date,image_url,published").order("created_at", { ascending: false }).limit(25),
        supabase.from("donation_settings").select("id,account_holder,qr_code_url").limit(1).maybeSingle(),
        supabase
          .from("admissions")
          .select("id,student_id,student_name,course,student_photo_url")
          .eq("status", "approved")
          .order("student_name", { ascending: true })
          .limit(80),
      ]);

    const rawStudents = (studentsQ.data || []) as StudentRow[];
    const withSigned = await Promise.all(
      rawStudents.map(async (s) => {
        if (!s.student_photo_url) return { ...s, signedUrl: "" };
        if (/^https?:\/\//i.test(s.student_photo_url)) {
          return { ...s, signedUrl: s.student_photo_url };
        }
        const { data } = await supabase.storage
          .from("admission-documents")
          .createSignedUrl(s.student_photo_url, 3600);
        return { ...s, signedUrl: data?.signedUrl || "" };
      })
    );

    return {
      unauthenticated: false as const,
      mediaRes,
      galleryRes,
      courses: (coursesQ.data || []) as CourseRow[],
      teachers: (teachersQ.data || []) as TeacherRow[],
      toppers: (toppersQ.data || []) as TopperRow[],
      notices: (noticesQ.data || []) as NoticeRow[],
      donation: (donationQ.data as DonationRow | null) || null,
      students: withSigned,
    };
  }, []);

  const applySnapshot = useCallback(
    (snap: Awaited<ReturnType<typeof fetchMediaSnapshot>>) => {
      if (snap.unauthenticated) {
        router.replace("/admin");
        return;
      }
      setMediaTableReady(snap.mediaRes.tableReady);
      setSiteMedia(snap.mediaRes.media);
      setGalleryTableReady(snap.galleryRes.tableReady);
      setGallery(snap.galleryRes.items);
      setCourses(snap.courses);
      setTeachers(snap.teachers);
      setToppers(snap.toppers);
      setNotices(snap.notices);
      setDonation(snap.donation);
      setStudents(snap.students);
    },
    [router]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await fetchMediaSnapshot();
      applySnapshot(snap);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Media load karne mein error aaya.");
    } finally {
      setLoading(false);
    }
  }, [fetchMediaSnapshot, applySnapshot]);

  useEffect(() => {
    let active = true;
    fetchMediaSnapshot()
      .then((snap) => {
        if (active) applySnapshot(snap);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Media load karne mein error aaya.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchMediaSnapshot, applySnapshot]);

  function notifySuccess(msg: string) {
    setError("");
    setMessage(msg);
  }

  /* =========================
     1. BRAND & BANNERS HANDLERS
  ========================== */

  async function saveSlot(slotKey: SiteMediaSlotKey, override?: Partial<SiteMediaItem>) {
    const current = { ...siteMedia[slotKey], ...override };
    setBusyKey(`slot-save-${slotKey}`);
    setError("");
    setMessage("");
    try {
      const payload = {
        slot_key: slotKey,
        label: current.label,
        title: current.title?.trim() || null,
        subtitle: current.subtitle?.trim() || null,
        alt_text: current.alt_text?.trim() || null,
        image_url: current.image_url || null,
        is_visible: current.is_visible,
        updated_at: new Date().toISOString(),
      };
      const { data, error: upsertError } = await supabase
        .from("site_media")
        .upsert(payload, { onConflict: "slot_key" })
        .select()
        .single();

      if (upsertError) throw new Error(upsertError.message);

      setSiteMedia((prev) => ({ ...prev, [slotKey]: data as SiteMediaItem }));
      if (slotKey === "logo") {
        applySiteLogoCssVar(data.is_visible ? data.image_url : "/mmbb-logo.svg");
      }
      notifySuccess(`${current.label} successfully updated.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Slot save nahi ho saka.");
    } finally {
      setBusyKey("");
    }
  }

  async function uploadSlotPhoto(slotKey: SiteMediaSlotKey, file: File | null) {
    if (!file) return;
    setBusyKey(`slot-upload-${slotKey}`);
    setError("");
    setMessage("");
    try {
      const oldUrl = siteMedia[slotKey].image_url;
      const newUrl = await uploadManagedImage(SITE_MEDIA_BUCKET, `slots/${slotKey}`, file, 6);
      await saveSlot(slotKey, { image_url: newUrl, is_visible: true });
      if (oldUrl && oldUrl !== newUrl) {
        await removeManagedImageByUrl(SITE_MEDIA_BUCKET, oldUrl);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Image upload fail ho gayi.");
    } finally {
      setBusyKey("");
    }
  }

  async function resetSlotToDefault(slotKey: SiteMediaSlotKey) {
    const def = DEFAULT_SITE_MEDIA[slotKey];
    const oldUrl = siteMedia[slotKey].image_url;
    setBusyKey(`slot-reset-${slotKey}`);
    try {
      await saveSlot(slotKey, {
        image_url: def.image_url,
        title: def.title,
        subtitle: def.subtitle,
        alt_text: def.alt_text,
        is_visible: true,
      });
      if (oldUrl && oldUrl !== def.image_url) {
        await removeManagedImageByUrl(SITE_MEDIA_BUCKET, oldUrl);
      }
    } finally {
      setBusyKey("");
    }
  }

  async function removeSlotPhoto(slotKey: SiteMediaSlotKey) {
    if (!window.confirm(`Kya aap ${siteMedia[slotKey].label} ki photo remove/hide karna chahte hain?`)) {
      return;
    }
    const oldUrl = siteMedia[slotKey].image_url;
    setBusyKey(`slot-remove-${slotKey}`);
    try {
      await saveSlot(slotKey, { image_url: null, is_visible: false });
      if (oldUrl) {
        await removeManagedImageByUrl(SITE_MEDIA_BUCKET, oldUrl);
      }
    } finally {
      setBusyKey("");
    }
  }

  /* =========================
     2. GALLERY HANDLERS
  ========================== */

  function openAddGallery() {
    setEditingGallery(null);
    setGalleryForm({
      ...emptyGalleryForm,
      display_order: String(gallery.length + 1),
    });
    setGalleryFile(null);
    setGalleryPreview("");
    setError("");
    setShowGalleryModal(true);
  }

  function openEditGallery(item: GalleryItem) {
    setEditingGallery(item);
    setGalleryForm({
      title: item.title,
      description: item.description || "",
      category: item.category || "Campus",
      display_order: String(item.display_order || 1),
      active: item.active,
    });
    setGalleryFile(null);
    setGalleryPreview(item.image_url || "");
    setError("");
    setShowGalleryModal(true);
  }

  function closeGalleryModal() {
    if (busyKey.startsWith("gallery-")) return;
    setShowGalleryModal(false);
    setEditingGallery(null);
    setGalleryFile(null);
    setGalleryPreview("");
  }

  async function seedDefaultGallery() {
    setBusyKey("gallery-seed");
    setError("");
    setMessage("");
    try {
      const payload = DEFAULT_GALLERY_ITEMS.map((item) => ({
        title: item.title,
        description: item.description,
        category: item.category,
        image_url: item.image_url,
        display_order: item.display_order,
        active: true,
      }));
      const { error: insertErr } = await supabase.from("gallery_items").insert(payload);
      if (insertErr) throw new Error(insertErr.message);
      await loadAll();
      notifySuccess("Default 6 gallery photos database mein import ho gayi hain.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Default gallery import nahi ho saki.");
    } finally {
      setBusyKey("");
    }
  }

  async function saveGalleryItem(e: FormEvent) {
    e.preventDefault();
    setBusyKey("gallery-save");
    setError("");
    setMessage("");
    try {
      const title = galleryForm.title.trim();
      if (!title) throw new Error("Photo title zaroori hai.");

      const orderNum = Math.max(1, Number(galleryForm.display_order) || 1);
      let finalUrl = editingGallery?.image_url || "";
      if (galleryFile) {
        finalUrl = await uploadManagedImage(SITE_MEDIA_BUCKET, "gallery", galleryFile, 6);
      }
      if (!finalUrl) throw new Error("Please upload a gallery image.");

      const payload = {
        title,
        description: galleryForm.description.trim() || null,
        category: galleryForm.category.trim() || "Campus",
        image_url: finalUrl,
        display_order: orderNum,
        active: galleryForm.active,
        updated_at: new Date().toISOString(),
      };

      if (editingGallery && !editingGallery.isFallback) {
        const { error: upErr } = await supabase
          .from("gallery_items")
          .update(payload)
          .eq("id", editingGallery.id);
        if (upErr) throw new Error(upErr.message);
        if (galleryFile && editingGallery.image_url && editingGallery.image_url !== finalUrl) {
          await removeManagedImageByUrl(SITE_MEDIA_BUCKET, editingGallery.image_url);
        }
        notifySuccess("Gallery photo update ho gayi.");
      } else {
        const { error: insErr } = await supabase.from("gallery_items").insert(payload);
        if (insErr) throw new Error(insErr.message);
        notifySuccess("Gallery photo add ho gayi.");
      }

      await loadAll();
      setShowGalleryModal(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gallery photo save nahi ho saki.");
    } finally {
      setBusyKey("");
    }
  }

  async function quickReplaceGalleryPhoto(item: GalleryItem, file: File | null) {
    if (!file) return;
    if (item.isFallback) {
      setError("Pehle 'Import Default 6 Photos' par click karein taaki default gallery items database mein edit ho sakein.");
      return;
    }
    setBusyKey(`gallery-replace-${item.id}`);
    setError("");
    setMessage("");
    try {
      const newUrl = await uploadManagedImage(SITE_MEDIA_BUCKET, "gallery", file, 6);
      const { error: upErr } = await supabase
        .from("gallery_items")
        .update({ image_url: newUrl, updated_at: new Date().toISOString() })
        .eq("id", item.id);
      if (upErr) throw new Error(upErr.message);
      await removeManagedImageByUrl(SITE_MEDIA_BUCKET, item.image_url);
      await loadAll();
      notifySuccess(`"${item.title}" ki photo badal di gayi.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gallery photo replace nahi ho saki.");
    } finally {
      setBusyKey("");
    }
  }

  async function toggleGalleryActive(item: GalleryItem) {
    if (item.isFallback) return;
    setBusyKey(`gallery-toggle-${item.id}`);
    const { error: upErr } = await supabase
      .from("gallery_items")
      .update({ active: !item.active, updated_at: new Date().toISOString() })
      .eq("id", item.id);
    if (upErr) setError(upErr.message);
    else {
      await loadAll();
      notifySuccess(`"${item.title}" ab ${!item.active ? "Visible" : "Hidden"} hai.`);
    }
    setBusyKey("");
  }

  async function deleteGalleryItem(item: GalleryItem) {
    if (item.isFallback) {
      setError("Pehle 'Import Default 6 Photos' par click karein, phir kisi bhi photo ko delete/edit kar sakte hain.");
      return;
    }
    if (!window.confirm(`"${item.title}" ko gallery se permanently delete karna hai?`)) return;
    setBusyKey(`gallery-del-${item.id}`);
    const { error: delErr } = await supabase.from("gallery_items").delete().eq("id", item.id);
    if (delErr) {
      setError(delErr.message);
      setBusyKey("");
      return;
    }
    await removeManagedImageByUrl(SITE_MEDIA_BUCKET, item.image_url);
    await loadAll();
    notifySuccess("Gallery photo delete ho gayi.");
    setBusyKey("");
  }

  /* =========================
     3. DYNAMIC MODULE PHOTOS
  ========================== */

  async function replaceRecordPhoto(
    kind: "course" | "teacher" | "topper" | "notice" | "donation",
    id: string,
    oldUrl: string | null,
    file: File | null
  ) {
    if (!file) return;
    setBusyKey(`${kind}-${id}`);
    setError("");
    setMessage("");
    try {
      const bucketMap = {
        course: SITE_MEDIA_BUCKET,
        teacher: "teacher-images",
        topper: "topper-images",
        notice: "notice-images",
        donation: "donation-assets",
      };
      const folderMap = {
        course: "courses",
        teacher: "",
        topper: "toppers",
        notice: "notices",
        donation: "",
      };
      const tableMap = {
        course: "courses",
        teacher: "teachers",
        topper: "toppers",
        notice: "notices",
        donation: "donation_settings",
      };
      const colMap = {
        course: "image_url",
        teacher: "image_url",
        topper: "photo_url",
        notice: "image_url",
        donation: "qr_code_url",
      };

      const bucket = bucketMap[kind];
      const newUrl = await uploadManagedImage(bucket, folderMap[kind], file, 5);
      const { error: upErr } = await supabase
        .from(tableMap[kind])
        .update({ [colMap[kind]]: newUrl, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (upErr) throw new Error(upErr.message);
      if (oldUrl && oldUrl !== newUrl) {
        await removeManagedImageByUrl(bucket, oldUrl);
      }
      await loadAll();
      notifySuccess("Photo successfully update ho gayi.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Photo update fail ho gayi.");
    } finally {
      setBusyKey("");
    }
  }

  async function removeRecordPhoto(
    kind: "course" | "teacher" | "topper" | "notice" | "donation",
    id: string,
    oldUrl: string | null
  ) {
    if (!oldUrl) return;
    if (!window.confirm("Kya aap is item ki photo remove karna chahte hain? Record safe rahega.")) return;
    setBusyKey(`${kind}-${id}`);
    setError("");
    setMessage("");
    try {
      const bucketMap = {
        course: SITE_MEDIA_BUCKET,
        teacher: "teacher-images",
        topper: "topper-images",
        notice: "notice-images",
        donation: "donation-assets",
      };
      const tableMap = {
        course: "courses",
        teacher: "teachers",
        topper: "toppers",
        notice: "notices",
        donation: "donation_settings",
      };
      const colMap = {
        course: "image_url",
        teacher: "image_url",
        topper: "photo_url",
        notice: "image_url",
        donation: "qr_code_url",
      };

      const { error: upErr } = await supabase
        .from(tableMap[kind])
        .update({ [colMap[kind]]: null, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (upErr) throw new Error(upErr.message);
      await removeManagedImageByUrl(bucketMap[kind], oldUrl);
      await loadAll();
      notifySuccess("Photo remove kar di gayi.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Photo remove nahi ho saki.");
    } finally {
      setBusyKey("");
    }
  }

  /* =========================
     4. STUDENT PHOTOS
  ========================== */

  async function replaceStudentPhoto(student: StudentRow, file: File | null) {
    if (!file) return;
    setBusyKey(`student-${student.id}`);
    setError("");
    setMessage("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `students/${student.id}/photo-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("admission-documents")
        .upload(path, file, { upsert: true, contentType: file.type || "image/jpeg" });
      if (upErr) throw new Error(upErr.message);

      const { error: dbErr } = await supabase
        .from("admissions")
        .update({ student_photo_url: path })
        .eq("id", student.id);
      if (dbErr) throw new Error(dbErr.message);

      await loadAll();
      notifySuccess(`${student.student_name} ki photo update ho gayi.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Student photo upload fail ho gayi.");
    } finally {
      setBusyKey("");
    }
  }

  async function removeStudentPhoto(student: StudentRow) {
    if (!student.student_photo_url) return;
    if (!window.confirm(`${student.student_name} ki photo remove karni hai?`)) return;
    setBusyKey(`student-${student.id}`);
    setError("");
    setMessage("");
    try {
      const oldPath = student.student_photo_url;
      const { error: dbErr } = await supabase
        .from("admissions")
        .update({ student_photo_url: null })
        .eq("id", student.id);
      if (dbErr) throw new Error(dbErr.message);

      if (oldPath && !/^https?:\/\//i.test(oldPath)) {
        await supabase.storage.from("admission-documents").remove([oldPath]);
      }
      await loadAll();
      notifySuccess(`${student.student_name} ki photo remove ho gayi.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Student photo remove nahi ho saki.");
    } finally {
      setBusyKey("");
    }
  }

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.student_name.toLowerCase().includes(q) ||
        (s.student_id || "").toLowerCase().includes(q) ||
        (s.course || "").toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  async function copySetupSql() {
    try {
      await navigator.clipboard.writeText(SITE_MEDIA_SETUP_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      setError("Copy nahi ho saka, please SQL file manually run karein.");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
          <p className="mt-4 text-sm font-bold text-slate-600">Loading all website photos &amp; media...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1550px] px-3 py-5 sm:px-6 lg:px-8 lg:py-8">
      {/* HEADER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 p-5 text-white shadow-xl sm:p-8">
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-200">
              Complete Website Media Access
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
              Website Photos &amp; Media Manager
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100">
              Yahan se website ki har ek photo — Logo, Hero Banner, About Photo, Campus Gallery, Courses, Teachers, Toppers, Notices, Donation QR aur Student Photos — directly upload, change, edit aur delete karein.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <FiRefreshCw /> Refresh
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-900 shadow-lg transition hover:bg-emerald-50"
            >
              <FiExternalLink /> View Public Site
            </Link>
          </div>
        </div>
      </div>

      {/* SETUP WARNING IF MIGRATION NOT APPLIED YET */}
      {(!mediaTableReady || !galleryTableReady) && (
        <div className="mt-5 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-black">One-Time Supabase Media Table Setup Required</h2>
              <p className="mt-1 text-xs leading-5 text-amber-800 sm:text-sm">
                Hero, About, Logo aur Gallery photos database mein save karne ke liye Supabase SQL Editor mein{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                  supabase/migrations/20261217_add_site_media_and_gallery.sql
                </code>{" "}
                run karein.
              </p>
            </div>
            <button
              type="button"
              onClick={copySetupSql}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-xs font-black text-white hover:bg-amber-800"
            >
              {sqlCopied ? <FiCheck /> : <FiCopy />}
              {sqlCopied ? "SQL Copied!" : "Copy Setup SQL"}
            </button>
          </div>
        </div>
      )}

      {/* ALERTS */}
      {message && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          <span className="flex items-center gap-2"><FiCheck /> {message}</span>
          <button onClick={() => setMessage("")} className="p-1"><FiX /></button>
        </div>
      )}
      {error && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          <span>⚠ {error}</span>
          <button onClick={() => setError("")} className="p-1"><FiX /></button>
        </div>
      )}

      {/* TABS */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {[
          { key: "brand", label: "Brand & Banners (3)" },
          { key: "gallery", label: `Campus Gallery (${gallery.length})` },
          {
            key: "content",
            label: `Courses, Teachers & Notices (${courses.length + teachers.length + toppers.length + notices.length + (donation ? 1 : 0)})`,
          },
          { key: "students", label: `Student Photos (${students.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as TabKey)}
            className={`shrink-0 rounded-2xl px-4 py-3 text-xs font-black transition sm:px-5 sm:text-sm ${
              tab === item.key
                ? "bg-emerald-800 text-white shadow-lg"
                : "admin-glass text-slate-700 hover:bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BRAND & BANNERS */}
      {tab === "brand" && (
        <section className="mt-5 grid gap-6 lg:grid-cols-3">
          {SLOT_ORDER.map((slotKey) => {
            const slot = siteMedia[slotKey];
            const def = DEFAULT_SITE_MEDIA[slotKey];
            const isLogo = slotKey === "logo";
            const isBusy = busyKey.includes(`slot-`) && busyKey.endsWith(slotKey);

            return (
              <article key={slotKey} className="admin-glass flex flex-col rounded-3xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-800">
                      {slotKey}
                    </span>
                    <h2 className="mt-2 text-xl font-black text-slate-900">{slot.label || def.label}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSlot(slotKey, { is_visible: !slot.is_visible })}
                    disabled={isBusy}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black ${
                      slot.is_visible
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {slot.is_visible ? <FiEye /> : <FiEyeOff />}
                    {slot.is_visible ? "Visible" : "Hidden"}
                  </button>
                </div>

                {/* PREVIEW */}
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {slot.image_url ? (
                    <div className={`relative flex h-52 w-full items-center justify-center ${isLogo ? "bg-white p-6" : ""}`}>
                      <img
                        src={slot.image_url}
                        alt={slot.alt_text || slot.label}
                        className={isLogo ? "h-36 w-36 object-contain" : "h-full w-full object-cover"}
                      />
                    </div>
                  ) : (
                    <div className="flex h-52 flex-col items-center justify-center text-slate-400">
                      <FiImage className="text-4xl" />
                      <p className="mt-2 text-xs font-bold">Image removed / hidden</p>
                    </div>
                  )}
                </div>

                <ImageSizeHint specKey={slotKey} compact className="mt-3" />

                {/* QUICK ACTIONS */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-black text-white shadow-sm hover:bg-emerald-800">
                    <FiUpload />
                    {isBusy ? "Uploading..." : "Change Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={isBusy}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const f = e.target.files?.[0] || null;
                        e.target.value = "";
                        uploadSlotPhoto(slotKey, f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => resetSlotToDefault(slotKey)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    title="Reset to built-in default"
                  >
                    <FiRotateCcw /> Reset
                  </button>
                  {slot.image_url && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => removeSlotPhoto(slotKey)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
                      title="Remove image"
                    >
                      <FiTrash2 /> Remove
                    </button>
                  )}
                </div>

                {/* EDITABLE METADATA */}
                <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-600">Heading / Title</span>
                    <input
                      value={slot.title || ""}
                      onChange={(e) =>
                        setSiteMedia((prev) => ({
                          ...prev,
                          [slotKey]: { ...prev[slotKey], title: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-600"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-600">Subtitle / Caption</span>
                    <textarea
                      rows={2}
                      value={slot.subtitle || ""}
                      onChange={(e) =>
                        setSiteMedia((prev) => ({
                          ...prev,
                          [slotKey]: { ...prev[slotKey], subtitle: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-600">Image Alt Text</span>
                    <input
                      value={slot.alt_text || ""}
                      onChange={(e) =>
                        setSiteMedia((prev) => ({
                          ...prev,
                          [slotKey]: { ...prev[slotKey], alt_text: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => saveSlot(slotKey)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <FiSave /> Save Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 2: CAMPUS GALLERY */}
      {tab === "gallery" && (
        <section className="mt-5">
          <div className="admin-glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-lg font-black text-slate-900 sm:text-xl">Campus Gallery Photos</h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Nayi photo add karein, existing photo replace karein, caption/order edit karein ya delete karein.
              </p>
              <ImageSizeHint specKey="gallery" compact className="mt-2 max-w-md" />
            </div>
            <div className="flex flex-wrap gap-2">
              {gallery.some((g) => g.isFallback) && (
                <button
                  type="button"
                  disabled={busyKey === "gallery-seed"}
                  onClick={seedDefaultGallery}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-black text-emerald-800 hover:bg-emerald-100"
                >
                  <FiRotateCcw /> Import Default 6 Photos
                </button>
              )}
              <button
                type="button"
                onClick={openAddGallery}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-md hover:bg-emerald-800 sm:text-sm"
              >
                <FiPlus /> Add Gallery Photo
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((item) => {
              const isBusy = busyKey.endsWith(item.id);
              return (
                <article key={item.id} className="admin-glass flex flex-col overflow-hidden rounded-3xl">
                  <div className="relative h-52 w-full bg-slate-100">
                    <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" />
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <span className="rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-black text-white backdrop-blur-sm">
                        #{item.display_order}
                      </span>
                      {item.category && (
                        <span className="rounded-full bg-emerald-700/90 px-2.5 py-1 text-[10px] font-black text-white">
                          {item.category}
                        </span>
                      )}
                    </div>
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-black ${
                        item.active ? "bg-emerald-600 text-white" : "bg-slate-700 text-white"
                      }`}
                    >
                      {item.active ? "ACTIVE" : "HIDDEN"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-black text-slate-900">{item.title}</h3>
                    <p className="mt-1 flex-1 text-xs leading-5 text-slate-600">
                      {item.description || "No caption added."}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {isBusy ? "Saving..." : "Change Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          disabled={isBusy}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            quickReplaceGalleryPhoto(item, f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => openEditGallery(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-black text-white hover:bg-blue-700"
                      >
                        <FiEdit2 /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={item.isFallback || isBusy}
                        onClick={() => toggleGalleryActive(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {item.active ? <FiEyeOff /> : <FiEye />}
                        {item.active ? "Hide" : "Show"}
                      </button>
                      <button
                        type="button"
                        disabled={item.isFallback || isBusy}
                        onClick={() => deleteGalleryItem(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <FiTrash2 /> Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: COURSES, TEACHERS, TOPPERS, NOTICES, DONATION QR */}
      {tab === "content" && (
        <section className="mt-5 space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Sections" },
              { id: "courses", label: `Courses (${courses.length})` },
              { id: "teachers", label: `Teachers (${teachers.length})` },
              { id: "toppers", label: `Toppers (${toppers.length})` },
              { id: "notices", label: `Notices (${notices.length})` },
              { id: "donate", label: "Donation QR" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setContentFilter(f.id as ContentSubFilter)}
                className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                  contentFilter === f.id
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* DONATION QR */}
          {(contentFilter === "all" || contentFilter === "donate") && (
            <div className="admin-glass rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Donation Page QR Code</h2>
                  <p className="text-xs text-slate-500">Public Donate page QR image</p>
                </div>
                <Link href="/admin/donate" className="text-xs font-black text-emerald-700 hover:underline">
                  Open Donate Page Editor ↗
                </Link>
              </div>
              {donation ? (
                <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-slate-50 p-2">
                    {donation.qr_code_url ? (
                      <img src={donation.qr_code_url} alt="QR Code" className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-xs font-bold text-slate-400">No QR</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5">
                    <ImageSizeHint specKey="donate" compact />
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {busyKey === `donation-${donation.id}` ? "Uploading..." : "Upload / Change QR"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            replaceRecordPhoto("donation", donation.id, donation.qr_code_url, f);
                          }}
                        />
                      </label>
                      {donation.qr_code_url && (
                        <button
                          type="button"
                          onClick={() => removeRecordPhoto("donation", donation.id, donation.qr_code_url)}
                          className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-black text-red-700 hover:bg-red-100"
                        >
                          <FiTrash2 /> Remove QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Donation settings record not created yet. Visit Donate Page Editor first.</p>
              )}
            </div>
          )}

          {/* COURSES */}
          {(contentFilter === "all" || contentFilter === "courses") && (
            <div className="admin-glass rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900">Course Photos ({courses.length})</h2>
                <Link href="/admin/courses" className="text-xs font-black text-emerald-700 hover:underline">
                  Manage Courses ↗
                </Link>
              </div>
              <ImageSizeHint specKey="course" compact className="mt-3" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {courses.map((c) => (
                  <div key={c.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-2xl">
                        {c.image_url ? (
                          <img src={c.image_url} alt={c.name} className="h-full w-full object-cover" />
                        ) : (
                          "📖"
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.duration || "Regular"}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {busyKey === `course-${c.id}` ? "Saving..." : c.image_url ? "Change" : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            replaceRecordPhoto("course", c.id, c.image_url, f);
                          }}
                        />
                      </label>
                      {c.image_url && (
                        <button
                          type="button"
                          onClick={() => removeRecordPhoto("course", c.id, c.image_url)}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                        >
                          <FiTrash2 /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TEACHERS */}
          {(contentFilter === "all" || contentFilter === "teachers") && (
            <div className="admin-glass rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900">Teacher Photos ({teachers.length})</h2>
                <Link href="/admin/teachers" className="text-xs font-black text-emerald-700 hover:underline">
                  Manage Teachers ↗
                </Link>
              </div>
              <ImageSizeHint specKey="teacher" compact className="mt-3" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {teachers.map((t) => (
                  <div key={t.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-2xl">
                        {t.image_url ? (
                          <img src={t.image_url} alt={t.name} className="h-full w-full object-cover" />
                        ) : (
                          "👨‍🏫"
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black text-slate-900">{t.name}</p>
                        <p className="truncate text-xs text-emerald-700 font-bold">{t.subject}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {busyKey === `teacher-${t.id}` ? "Saving..." : t.image_url ? "Change" : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            replaceRecordPhoto("teacher", t.id, t.image_url, f);
                          }}
                        />
                      </label>
                      {t.image_url && (
                        <button
                          type="button"
                          onClick={() => removeRecordPhoto("teacher", t.id, t.image_url)}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                        >
                          <FiTrash2 /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOPPERS */}
          {(contentFilter === "all" || contentFilter === "toppers") && (
            <div className="admin-glass rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900">Topper Photos ({toppers.length})</h2>
                <Link href="/admin/toppers" className="text-xs font-black text-emerald-700 hover:underline">
                  Manage Toppers ↗
                </Link>
              </div>
              <ImageSizeHint specKey="topper" compact className="mt-3" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {toppers.map((tp) => (
                  <div key={tp.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-50 text-2xl">
                        {tp.photo_url ? (
                          <img src={tp.photo_url} alt={tp.student_name} className="h-full w-full object-cover" />
                        ) : (
                          "🎓"
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black text-slate-900">{tp.student_name}</p>
                        <p className="text-xs font-bold text-amber-600">Rank {tp.rank}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {busyKey === `topper-${tp.id}` ? "Saving..." : tp.photo_url ? "Change" : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            replaceRecordPhoto("topper", tp.id, tp.photo_url, f);
                          }}
                        />
                      </label>
                      {tp.photo_url && (
                        <button
                          type="button"
                          onClick={() => removeRecordPhoto("topper", tp.id, tp.photo_url)}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                        >
                          <FiTrash2 /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NOTICES */}
          {(contentFilter === "all" || contentFilter === "notices") && (
            <div className="admin-glass rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900">Notice Board Photos ({notices.length})</h2>
                <Link href="/admin/notices" className="text-xs font-black text-emerald-700 hover:underline">
                  Manage Notices ↗
                </Link>
              </div>
              <ImageSizeHint specKey="notice" compact className="mt-3" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {notices.map((n) => (
                  <div key={n.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-2xl">
                        {n.image_url ? (
                          <img src={n.image_url} alt={n.title} className="h-full w-full object-cover" />
                        ) : (
                          "📢"
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-500">{n.notice_date || "No date"}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
                        <FiUpload /> {busyKey === `notice-${n.id}` ? "Saving..." : n.image_url ? "Change" : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            e.target.value = "";
                            replaceRecordPhoto("notice", n.id, n.image_url, f);
                          }}
                        />
                      </label>
                      {n.image_url && (
                        <button
                          type="button"
                          onClick={() => removeRecordPhoto("notice", n.id, n.image_url)}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                        >
                          <FiTrash2 /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: STUDENT PHOTOS */}
      {tab === "students" && (
        <section className="mt-5 space-y-5">
          <div className="admin-glass rounded-3xl p-4 sm:p-5">
            <div className="relative">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student by name, ID or course..."
                className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm font-medium outline-none focus:border-emerald-600"
              />
            </div>
            <ImageSizeHint specKey="student_photo" compact className="mt-3" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredStudents.map((s) => (
              <div key={s.id} className="admin-glass flex flex-col gap-3 rounded-3xl p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50 text-lg font-black text-emerald-800">
                    {s.signedUrl ? (
                      <img src={s.signedUrl} alt={s.student_name} className="h-full w-full object-cover" />
                    ) : (
                      s.student_name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black text-slate-900">{s.student_name}</p>
                    <p className="text-xs font-bold text-emerald-700">{s.student_id || "—"}</p>
                    <p className="truncate text-[11px] text-slate-500">{s.course || "—"}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800">
                    <FiUpload /> {busyKey === `student-${s.id}` ? "Saving..." : s.signedUrl ? "Change" : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        e.target.value = "";
                        replaceStudentPhoto(s, f);
                      }}
                    />
                  </label>
                  {s.student_photo_url && (
                    <button
                      type="button"
                      onClick={() => removeStudentPhoto(s)}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                    >
                      <FiTrash2 />
                    </button>
                  )}
                  <Link
                    href={`/admin/students/${encodeURIComponent(s.student_id || s.id)}`}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    title="Open student profile"
                  >
                    ↗
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* GALLERY ADD / EDIT MODAL */}
      {showGalleryModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
          onClick={closeGalleryModal}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">Campus Gallery</p>
                <h2 className="mt-1 text-xl font-black text-slate-900">
                  {editingGallery ? "Edit Gallery Photo" : "Add Gallery Photo"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeGalleryModal}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl font-bold text-slate-600 hover:bg-slate-200"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveGalleryItem} className="space-y-4 overflow-y-auto p-5 sm:p-6">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Photo *</label>
                <ImageSizeHint specKey="gallery" className="mb-2.5" />
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center">
                  {galleryPreview ? (
                    <img
                      src={galleryPreview}
                      alt="Preview"
                      className="h-28 w-full rounded-xl object-cover sm:w-36"
                    />
                  ) : (
                    <div className="flex h-28 w-full items-center justify-center rounded-xl bg-white text-slate-400 sm:w-36">
                      <FiImage className="text-3xl" />
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white hover:bg-slate-800">
                    <FiUpload /> {galleryPreview ? "Change Photo" : "Choose Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setGalleryFile(f);
                        if (f) setGalleryPreview(URL.createObjectURL(f));
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Title *</span>
                  <input
                    required
                    value={galleryForm.title}
                    onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                    placeholder="e.g. Library"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Category</span>
                  <input
                    value={galleryForm.category}
                    onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                    placeholder="Campus / Academics / Events"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-sm font-bold text-slate-700">Caption / Description</span>
                <textarea
                  rows={3}
                  value={galleryForm.description}
                  onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })}
                  placeholder="Short description shown on gallery card..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Display Order</span>
                  <input
                    type="number"
                    min="1"
                    value={galleryForm.display_order}
                    onChange={(e) => setGalleryForm({ ...galleryForm, display_order: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={galleryForm.active}
                    onChange={(e) => setGalleryForm({ ...galleryForm, active: e.target.checked })}
                    className="h-5 w-5 accent-emerald-700"
                  />
                  <span className="text-sm font-bold text-slate-800">Show on website</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={closeGalleryModal}
                  className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyKey === "gallery-save"}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-black text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <FiSave /> {busyKey === "gallery-save" ? "Saving..." : "Save Photo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
