"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiCheckCircle,
  FiChevronDown,
  FiDownload,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiUser,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { publicSupabase } from "@/app/lib/supabase/public";
import {
  downloadMarksheetPdf,
  marksheetPrintHtml,
  openMarksheetPrint,
} from "@/lib/marksheet-print";
import { buildWhatsAppShareUrl } from "@/lib/share-helpers";

export type CatalogExam = {
  id: string;
  exam_name: string;
  exam_date: string | null;
  session: string | null;
  subject_count: number;
  published_count: number;
};

type PublicMark = {
  subject: string;
  max_marks: number;
  obtained_marks: number | null;
  grade: string | null;
  result_status: string | null;
  attendance_status: string | null;
  remarks: string | null;
};

type PublicExam = {
  id: string;
  master_exam_id?: string | null;
  exam_type: string | null;
  exam_name: string;
  exam_date: string | null;
  session: string | null;
  remarks: string | null;
  result_status: string | null;
  marks: PublicMark[];
};

type PublicStudent = {
  student_id: string | null;
  application_number: string | null;
  student_name: string;
  father_name: string | null;
  guardian_name: string | null;
  course: string | null;
  date_of_birth: string | null;
  admission_year: number | null;
};

type LookupResponse = {
  found: boolean;
  reason?: string;
  student?: PublicStudent;
  exams?: PublicExam[];
};

function calcGrade(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

function summarizeExam(exam: PublicExam) {
  const rows = Array.isArray(exam.marks) ? exam.marks : [];
  const presentRows = rows.filter(
    (m) =>
      String(m.attendance_status || "").toLowerCase() !== "absent" &&
      String(m.result_status || "").toLowerCase() !== "absent"
  );
  const max = presentRows.reduce((s, m) => s + Number(m.max_marks || 0), 0);
  const got = presentRows.reduce((s, m) => s + Number(m.obtained_marks || 0), 0);
  const pct = max > 0 ? (got / max) * 100 : 0;
  const incomplete =
    rows.some(
      (m) =>
        String(m.attendance_status || "").toLowerCase() === "absent" ||
        String(m.result_status || "").toLowerCase() === "absent"
    ) || String(exam.result_status || "").toLowerCase() === "incomplete";
  const passed =
    !incomplete &&
    presentRows.length > 0 &&
    presentRows.every((m) => String(m.result_status || "").toLowerCase() === "pass");
  const finalStatus = incomplete ? "INCOMPLETE" : passed ? "PASS" : "FAIL";
  const division = incomplete
    ? "Incomplete"
    : !passed
      ? "Re-appear"
      : pct >= 60
        ? "1st Division"
        : pct >= 45
          ? "2nd Division"
          : pct >= 33
            ? "3rd Division"
            : "Pass";
  const passedCount = presentRows.filter(
    (m) => String(m.result_status || "").toLowerCase() === "pass"
  ).length;
  let bestSubject: { subject: string; pct: number } | null = null;
  for (const m of presentRows) {
    const mm = Number(m.max_marks || 0);
    const om = Number(m.obtained_marks || 0);
    if (mm > 0) {
      const sp = (om / mm) * 100;
      if (!bestSubject || sp > bestSubject.pct) {
        bestSubject = { subject: m.subject, pct: sp };
      }
    }
  }
  return {
    rows,
    max,
    got,
    pct,
    incomplete,
    passed,
    finalStatus,
    division,
    passedCount,
    totalSubjects: rows.length,
    bestSubject,
    grade: calcGrade(pct),
  };
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  const parsed = new Date(`${d.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? d
    : parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PublicResultChecker({
  examCatalog = [],
}: {
  examCatalog?: CatalogExam[];
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [dob, setDob] = useState("");
  const [preferredExamName, setPreferredExamName] = useState("");
  const [searching, setSearching] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ student: PublicStudent; exams: PublicExam[] } | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [recentLookup, setRecentLookup] = useState<{
    identifier: string;
    dob: string;
    studentName?: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem("mmbb_last_result_lookup");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.identifier && parsed?.dob) {
            setRecentLookup(parsed);
          }
        }
      } catch {
        // Ignore storage restrictions.
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function pickCatalogExam(exam: CatalogExam) {
    setPreferredExamName(exam.exam_name);
    if (result?.exams.length) {
      const matched = result.exams.find(
        (ex) =>
          ex.master_exam_id === exam.id ||
          ex.exam_name.trim().toLowerCase() === exam.exam_name.trim().toLowerCase()
      );
      if (matched) setSelectedExamId(matched.id);
    } else {
      inputRef.current?.focus();
    }
  }

  async function handleCheck(e: FormEvent) {
    e.preventDefault();
    setError("");
    const cleanId = identifier.trim().toUpperCase();
    if (!cleanId) {
      setError("Please enter your Student ID or Application Number.");
      return;
    }
    if (!dob) {
      setError("Please select your Date of Birth.");
      return;
    }

    setSearching(true);
    try {
      const { data, error: rpcErr } = await publicSupabase.rpc("lookup_public_student_result", {
        p_identifier: cleanId,
        p_dob: dob,
      });
      if (rpcErr) {
        if (rpcErr.message.toLowerCase().includes("function") || rpcErr.code === "PGRST202") {
          throw new Error(
            "Direct result search database setup pending hai. Aap abhi Student Portal Login se apna result aur marksheet dekh sakte hain."
          );
        }
        throw rpcErr;
      }

      const payload = (data || {}) as LookupResponse;
      if (!payload.found || !payload.student) {
        setResult(null);
        setError(
          payload.reason ||
            "Koi matching student record nahi mila. Apna Student ID / Application Number aur Date of Birth verify karein."
        );
        return;
      }

      const examList = Array.isArray(payload.exams) ? payload.exams : [];
      setResult({ student: payload.student, exams: examList });

      const savedRecent = {
        identifier: cleanId,
        dob,
        studentName: payload.student.student_name,
      };
      setRecentLookup(savedRecent);
      try {
        localStorage.setItem("mmbb_last_result_lookup", JSON.stringify(savedRecent));
      } catch {
        // Ignore storage quota errors.
      }

      if (examList.length) {
        const preferred = preferredExamName
          ? examList.find(
              (ex) => ex.exam_name.trim().toLowerCase() === preferredExamName.trim().toLowerCase()
            )
          : null;
        setSelectedExamId((preferred || examList[0]).id);
      } else {
        setSelectedExamId("");
      }
    } catch (err: unknown) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : "Result fetch karne me dikkat hui. Please try again or use Student Login."
      );
    } finally {
      setSearching(false);
    }
  }

  const activeExam = useMemo(() => {
    if (!result?.exams.length) return null;
    return result.exams.find((e) => e.id === selectedExamId) || result.exams[0];
  }, [result, selectedExamId]);

  const activeSummary = useMemo(() => {
    return activeExam ? summarizeExam(activeExam) : null;
  }, [activeExam]);

  function getMarksheetHtml() {
    if (!result || !activeExam) return "";
    return marksheetPrintHtml(
      {
        student_name: result.student.student_name,
        student_id: result.student.student_id,
        father_name: result.student.father_name,
        guardian_name: result.student.guardian_name,
        course: result.student.course,
        date_of_birth: result.student.date_of_birth,
        application_number: result.student.application_number,
      },
      {
        exam_name: activeExam.exam_name,
        exam_date: activeExam.exam_date,
        session: activeExam.session,
        remarks: activeExam.remarks,
        result_status: activeExam.result_status,
        student_exam_marks: activeSummary?.rows || [],
      },
      ""
    );
  }

  async function handleDownloadPdf() {
    if (!result || !activeExam) return;
    setDownloading(true);
    try {
      const html = getMarksheetHtml();
      const safeName = (result.student.student_id || result.student.student_name).replace(
        /[^a-zA-Z0-9_-]+/g,
        "_"
      );
      await downloadMarksheetPdf(html, `${safeName}_Marksheet.pdf`);
    } catch {
      setError("PDF download failed. Print button se Save as PDF use karein.");
    } finally {
      setDownloading(false);
    }
  }

  const waShareHref =
    result && activeExam && activeSummary
      ? buildWhatsAppShareUrl(
          `*Madrasa Majmaul Bahrain Bijol — Exam Result*\n\n*Student:* ${result.student.student_name}\n*ID:* ${
            result.student.student_id || result.student.application_number || "—"
          }\n*Exam:* ${activeExam.exam_name}\n*Score:* ${activeSummary.got} / ${activeSummary.max} (${activeSummary.pct.toFixed(
            1
          )}%)\n*Status:* ${activeSummary.finalStatus} (Grade ${activeSummary.grade})\n\nCheck result online: https://madrasa-majmaul-bahrain-bijol.vercel.app/results`
        )
      : "";

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      {/* LEFT 7 COLS: RESULT SEARCH & SCORECARD */}
      <div className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-white shadow-xl lg:col-span-7">
        <div className="bg-gradient-to-r from-[#041D15] via-[#062B1F] to-[#0B4631] px-5 py-5 text-white sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-amber-300">
                <FiAward /> Instant Result Verification
              </span>
              <h2 className="mt-1 text-xl font-black sm:text-2xl">
                Check Your Exam Result Online
              </h2>
              <p className="mt-1 text-xs text-emerald-100/85">
                Student ID ya Application Number aur Date of Birth bharein, phir apna exam chunein (Half Yearly, Annual, ya Test).
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white hover:text-emerald-950"
            >
              <FiUser /> Full Student Portal
            </Link>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <form onSubmit={handleCheck} className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <label className="block sm:col-span-5">
              <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wider text-slate-600">
                Student ID / Application No. *
              </span>
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
                  placeholder="MMBBMDR0802 or MMBB-2026-..."
                  required
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </label>

            <label className="block sm:col-span-4">
              <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wider text-slate-600">
                Date of Birth *
              </span>
              <div className="relative">
                <FiCalendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 text-xs font-black text-emerald-950 shadow-md transition hover:brightness-105 disabled:opacity-60 sm:col-span-3 sm:text-sm"
            >
              {searching ? <FiRefreshCw className="animate-spin" /> : <FiSearch />}
              {searching ? "Checking..." : "Find Result"}
            </button>
          </form>

          {recentLookup && !result && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
              <span>
                Last Checked:{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier(recentLookup.identifier);
                    setDob(recentLookup.dob);
                  }}
                  className="font-extrabold text-emerald-800 underline"
                >
                  {recentLookup.studentName
                    ? `${recentLookup.studentName} (${recentLookup.identifier})`
                    : recentLookup.identifier}
                </button>
              </span>
              <button
                type="button"
                onClick={() => {
                  setRecentLookup(null);
                  try {
                    localStorage.removeItem("mmbb_last_result_lookup");
                  } catch {
                    // Ignore storage errors.
                  }
                }}
                className="font-bold text-slate-500 hover:text-rose-600"
              >
                Clear
              </button>
            </div>
          )}

          {preferredExamName && !result && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
              <span>
                Selected Exam: <b>{preferredExamName}</b> — ab Student ID &amp; Date of Birth bharein.
              </span>
              <button
                type="button"
                onClick={() => setPreferredExamName("")}
                className="font-bold text-emerald-700 hover:underline"
              >
                Clear
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-bold text-amber-900 sm:text-sm">
              <span>{error}</span>
              <Link
                href="/login"
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-extrabold text-white"
              >
                Student Login <FiCheckCircle />
              </Link>
            </div>
          )}

          {!result && !error && (
            <div className="mt-5 grid gap-3 rounded-2xl border border-emerald-900/10 bg-[#F7FAF7] p-4 sm:grid-cols-3">
              <div>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-800 text-[11px] font-black text-white">
                  1
                </span>
                <p className="mt-2 text-xs font-extrabold text-slate-900">Enter Student Details</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-600">
                  Student ID (e.g. MMBB...) ya Application No. aur DOB bharein.
                </p>
              </div>
              <div>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-800 text-[11px] font-black text-white">
                  2
                </span>
                <p className="mt-2 text-xs font-extrabold text-slate-900">Select Exam</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-600">
                  Half Yearly, Annual ya jo bhi exam uploaded hai usko choose karein.
                </p>
              </div>
              <div>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-800 text-[11px] font-black text-white">
                  3
                </span>
                <p className="mt-2 text-xs font-extrabold text-slate-900">Download Marksheet</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-600">
                  Subject marks, % aur official A4 PDF marksheet download karein.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-6 space-y-5 border-t border-slate-200 pt-5">
              {/* VERIFIED STUDENT & EXAM DROPDOWN */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                      Verified Student Record
                    </p>
                    <h3 className="mt-0.5 text-lg font-black text-slate-900">
                      {result.student.student_name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-slate-600">
                      ID: <b>{result.student.student_id || result.student.application_number || "—"}</b>
                      {" · "}
                      Course: <b>{result.student.course || "—"}</b>
                      {(result.student.father_name || result.student.guardian_name) && (
                        <>
                          {" · "}
                          Guardian: <b>{result.student.father_name || result.student.guardian_name}</b>
                        </>
                      )}
                    </p>
                  </div>

                  {result.exams.length > 0 && (
                    <label className="block sm:min-w-[230px]">
                      <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-emerald-800">
                        Select Examination ({result.exams.length})
                      </span>
                      <div className="relative">
                        <select
                          value={activeExam?.id || ""}
                          onChange={(e) => setSelectedExamId(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-emerald-300 bg-white py-2 pl-3 pr-8 text-xs font-extrabold text-emerald-950 outline-none focus:border-emerald-700"
                        >
                          {result.exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.exam_name}
                              {ex.session ? ` (${ex.session})` : ""}
                            </option>
                          ))}
                        </select>
                        <FiChevronDown className="pointer-events-none absolute right-2.5 top-2.5 text-emerald-800" />
                      </div>
                    </label>
                  )}
                </div>

                {result.exams.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-emerald-200/70 pt-3">
                    {result.exams.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExamId(ex.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                          activeExam?.id === ex.id
                            ? "bg-emerald-800 text-white shadow-xs"
                            : "bg-white text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100"
                        }`}
                      >
                        {ex.exam_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!activeExam || !activeSummary ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-600">
                  Is student ke liye abhi koi examination result upload nahi hua hai.
                </div>
              ) : (
                <>
                  {/* METRIC CARDS */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Total Score
                      </p>
                      <p className="mt-1 text-lg font-black text-slate-900">
                        {activeSummary.got} / {activeSummary.max}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Percentage &amp; Div
                      </p>
                      <p className="mt-1 text-lg font-black text-emerald-800">
                        {activeSummary.max > 0 ? `${activeSummary.pct.toFixed(1)}%` : "—"}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">{activeSummary.division}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Grade &amp; Subjects
                      </p>
                      <p className="mt-1 text-lg font-black text-slate-900">
                        {activeSummary.incomplete ? "—" : activeSummary.grade}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">
                        {activeSummary.passedCount}/{activeSummary.totalSubjects} Passed
                      </p>
                    </div>
                    <div
                      className={`rounded-2xl border p-3 ${
                        activeSummary.incomplete
                          ? "border-amber-200 bg-amber-50 text-amber-900"
                          : activeSummary.passed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : "border-rose-200 bg-rose-50 text-rose-900"
                      }`}
                    >
                      <p className="text-[10px] font-black uppercase tracking-wider opacity-80">
                        Result
                      </p>
                      <p className="mt-1 text-lg font-black">{activeSummary.finalStatus}</p>
                    </div>
                  </div>

                  {(activeSummary.bestSubject || activeExam.remarks) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-2.5 text-xs text-slate-700">
                      {activeSummary.bestSubject && (
                        <span>
                          Top Subject:{" "}
                          <b className="text-emerald-900">
                            {activeSummary.bestSubject.subject} ({activeSummary.bestSubject.pct.toFixed(0)}%)
                          </b>
                        </span>
                      )}
                      {activeExam.remarks && (
                        <span>
                          Remarks: <b>{activeExam.remarks}</b>
                        </span>
                      )}
                    </div>
                  )}

                  {/* SUBJECT SCORECARD TABLE */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-black text-slate-900">{activeExam.exam_name}</p>
                        <p className="text-xs text-slate-500">
                          {fmtDate(activeExam.exam_date)}
                          {activeExam.session ? ` · Session ${activeExam.session}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openMarksheetPrint(getMarksheetHtml(), `${activeExam.exam_name} Marksheet`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-700"
                        >
                          <FiPrinter /> Print
                        </button>
                        <button
                          type="button"
                          disabled={downloading}
                          onClick={handleDownloadPdf}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          <FiDownload /> {downloading ? "..." : "PDF"}
                        </button>
                        {waShareHref && (
                          <a
                            href={waShareHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-1.5 text-xs font-black text-white hover:bg-green-700"
                          >
                            <FaWhatsapp /> Share
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[500px] text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-y border-slate-200 bg-white text-[11px] font-black uppercase tracking-wider text-slate-500">
                            <th className="px-4 py-2.5">Subject</th>
                            <th className="px-3 py-2.5 text-center">Full</th>
                            <th className="px-3 py-2.5 text-center">Obtained</th>
                            <th className="px-3 py-2.5 text-center">%</th>
                            <th className="px-3 py-2.5 text-center">Grade</th>
                            <th className="px-4 py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {activeSummary.rows.map((m, idx) => {
                            const absent =
                              String(m.attendance_status || "").toLowerCase() === "absent" ||
                              String(m.result_status || "").toLowerCase() === "absent";
                            const pctVal =
                              !absent && Number(m.max_marks) > 0
                                ? (Number(m.obtained_marks || 0) / Number(m.max_marks)) * 100
                                : null;
                            const isPass =
                              !absent && String(m.result_status || "").toLowerCase() === "pass";
                            return (
                              <tr key={`${m.subject}-${idx}`}>
                                <td className="px-4 py-2.5 font-bold text-slate-900">{m.subject}</td>
                                <td className="px-3 py-2.5 text-center text-slate-600">{m.max_marks}</td>
                                <td className="px-3 py-2.5 text-center font-black text-slate-900">
                                  {absent ? "AB" : m.obtained_marks ?? "—"}
                                </td>
                                <td className="px-3 py-2.5 text-center text-slate-600">
                                  {pctVal !== null ? `${pctVal.toFixed(1)}%` : "—"}
                                </td>
                                <td className="px-3 py-2.5 text-center font-bold text-slate-800">
                                  {absent
                                    ? "AB"
                                    : m.grade || (pctVal !== null ? calcGrade(pctVal) : "—")}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                                      absent
                                        ? "bg-amber-100 text-amber-800"
                                        : isPass
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-rose-100 text-rose-800"
                                    }`}
                                  >
                                    {absent ? "Absent" : m.result_status || "—"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT 5 COLS: PUBLISHED EXAMINATIONS BOARD (ALWAYS POPULATED & CLICKABLE) */}
      <aside className="space-y-4 lg:col-span-5">
        <div className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-emerald-700">
                <FiBookOpen /> Announced Results
              </p>
              <h3 className="mt-0.5 text-lg font-black text-slate-900">
                Published Examinations
              </h3>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900">
              {examCatalog.length} Active
            </span>
          </div>

          <div className="p-4 sm:p-5">
            {examCatalog.length === 0 ? (
              <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-[#F7FAF7]">
                <img
                  src="/images/course-alimiyat.jpg"
                  alt="Madrasa Examination Board"
                  className="h-32 w-full object-cover"
                />
                <div className="p-4">
                  <p className="text-sm font-extrabold text-slate-900">
                    Examination Board Schedules &amp; Records
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Admin dwara upload kiye gaye sabhi Half Yearly, Annual aur Common Tests ke results yahan show hote hain. Apna Student ID &amp; DOB daal kar check karein.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {examCatalog.map((ex) => {
                  const isPicked =
                    preferredExamName.trim().toLowerCase() === ex.exam_name.trim().toLowerCase();
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => pickCatalogExam(ex)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        isPicked
                          ? "border-emerald-600 bg-emerald-50 shadow-xs"
                          : "border-slate-200 bg-slate-50/70 hover:border-emerald-300 hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-black text-slate-900">
                          {ex.exam_name}
                        </h4>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                          {fmtDate(ex.exam_date)}
                          {ex.session ? ` · Session ${ex.session}` : ""}
                          {ex.subject_count ? ` · ${ex.subject_count} Subjects` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-xl bg-emerald-800 px-3 py-1.5 text-[11px] font-extrabold text-white">
                        {ex.published_count > 0 ? `${ex.published_count} Results` : "Check"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ACADEMIC SUPPORT CARD WITH PHOTO */}
        <div className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-md">
          <div className="grid grid-cols-[110px_1fr] items-center gap-3.5 p-3.5">
            <img
              src="/library.jpg"
              alt="Examination Helpdesk"
              className="h-24 w-full rounded-2xl object-cover"
            />
            <div className="min-w-0 pr-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                Need Marksheet Help?
              </p>
              <h4 className="mt-0.5 text-sm font-black text-slate-900">
                Student Portal &amp; Helpdesk
              </h4>
              <p className="mt-1 text-[11px] leading-4 text-slate-600">
                ID card, attendance aur fee receipts dekhne ke liye portal me login karein.
              </p>
              <Link
                href="/login"
                className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 hover:underline"
              >
                Open Student Login →
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
