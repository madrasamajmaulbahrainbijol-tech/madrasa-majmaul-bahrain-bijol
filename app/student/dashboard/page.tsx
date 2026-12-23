"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiDownload,
  FiFileText,
  FiHome,
  FiLayers,
  FiLogOut,
  FiMapPin,
  FiPhone,
  FiPrinter,
  FiShield,
  FiUser,
  FiXCircle,
} from "react-icons/fi";
import { supabase } from "../../lib/supabase";
import { useSiteMedia } from "@/app/components/SiteMediaProvider";
import {
  downloadMarksheetPdf,
  marksheetPrintHtml,
  openMarksheetPrint,
} from "@/lib/marksheet-print";

const LOGO = "/mmbb-logo.svg";
const STUDENT_PORTAL_COMPLETE_V2 = true;

type TabKey = "overview" | "results" | "fees" | "attendance" | "id-card" | "profile";

type AdmissionRecord = {
  id: string;
  application_number: string | null;
  student_name: string;
  date_of_birth: string | null;
  gender: string | null;
  father_name: string | null;
  mother_name: string | null;
  guardian_name: string | null;
  guardian_relation: string | null;
  mobile: string | null;
  contact_number_2: string | null;
  alternate_mobile: string | null;
  email: string | null;
  course: string | null;
  previous_education: string | null;
  occupation: string | null;
  address: string | null;
  full_address: string | null;
  village_city: string | null;
  city: string | null;
  post_office: string | null;
  district: string | null;
  state: string | null;
  pin_code: string | null;
  country: string | null;
  student_photo_url: string | null;
  student_document_type: string | null;
  student_document_url: string | null;
  certificate_type: string | null;
  certificate_url: string | null;
  student_id: string | null;
  admission_year: number | string | null;
  status: string | null;
  approved_at: string | null;
  created_at: string;
};

type StudentAccountRecord = {
  id: string;
  admission_id: string;
  student_id: string | null;
  account_status: string | null;
  password_created: boolean | null;
  approved_at: string | null;
  last_login_at: string | null;
};

type AttendanceRow = {
  attendance_date: string;
  status: string;
  remarks: string | null;
};

type ExamRow = {
  id: string;
  exam_type: string | null;
  exam_name: string;
  exam_date: string | null;
  session: string | null;
  remarks: string | null;
  result_status: string | null;
};

type ExamMarkRow = {
  exam_id: string;
  subject: string;
  max_marks: number;
  obtained_marks: number | null;
  grade: string | null;
  result_status: string | null;
  attendance_status: string | null;
  remarks: string | null;
};

type FeeRow = {
  fee_month: string;
  amount_due: number | null;
  amount_paid: number | null;
  payment_date: string | null;
  payment_method: string | null;
  receipt_number: string | null;
  remarks: string | null;
};

function Field({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-emerald-200 hover:bg-white">
      <p className="text-[10px] font-black uppercase tracking-[1.4px] text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-extrabold text-slate-900">
        {String(value || "—")}
      </p>
    </div>
  );
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function money(v: unknown) {
  return `₹${Number(v || 0).toLocaleString("en-IN")}`;
}

function esc(v: unknown) {
  return String(v ?? "").replace(/[&<>\"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c] || c)
  );
}

function grade(p: number) {
  if (p >= 90) return "A+";
  if (p >= 80) return "A";
  if (p >= 70) return "B+";
  if (p >= 60) return "B";
  if (p >= 50) return "C";
  if (p >= 40) return "D";
  return "F";
}

function computeExamStats(exam: ExamRow, allMarks: ExamMarkRow[]) {
  const rows = allMarks.filter((m) => m.exam_id === exam.id);
  const presentRows = rows.filter(
    (m) =>
      String(m.attendance_status || "").toLowerCase() !== "absent" &&
      String(m.result_status || "").toLowerCase() !== "absent"
  );
  const max = presentRows.reduce((s, m) => s + Number(m.max_marks || 0), 0);
  const got = presentRows.reduce(
    (s, m) =>
      s + (m.obtained_marks === null || m.obtained_marks === undefined ? 0 : Number(m.obtained_marks || 0)),
    0
  );
  const pct = max ? (got / max) * 100 : 0;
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
  return { rows, max, got, pct, incomplete, passed, finalStatus };
}

export default function StudentDashboard() {
  const { logoUrl } = useSiteMedia();
  const brandLogo = logoUrl || LOGO;

  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [admission, setAdmission] = useState<AdmissionRecord | null>(null);
  const [account, setAccount] = useState<StudentAccountRecord | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [marks, setMarks] = useState<ExamMarkRow[]>([]);
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [busy, setBusy] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState<"all" | "present" | "absent" | "leave">("all");

  useEffect(() => {
    void STUDENT_PORTAL_COMPLETE_V2;
    async function load() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          window.location.href = "/login";
          return;
        }
        const { data: acc, error: ae } = await supabase
          .from("student_accounts")
          .select("id,admission_id,student_id,account_status,password_created,approved_at,last_login_at")
          .eq("auth_user_id", user.id)
          .maybeSingle();
        if (ae) throw ae;
        if (!acc || acc.account_status !== "approved") {
          await supabase.auth.signOut();
          window.location.href = "/login";
          return;
        }
        if (!acc.password_created || user.user_metadata?.must_change_password) {
          window.location.href = "/login";
          return;
        }
        setAccount(acc as StudentAccountRecord);

        const [a, at, ex, fe] = await Promise.all([
          supabase
            .from("admissions")
            .select(
              "id,application_number,student_name,date_of_birth,gender,father_name,mother_name,guardian_name,guardian_relation,mobile,contact_number_2,alternate_mobile,email,course,previous_education,occupation,address,full_address,village_city,city,post_office,district,state,pin_code,country,student_photo_url,student_document_type,student_document_url,certificate_type,certificate_url,student_id,admission_year,status,approved_at,created_at"
            )
            .eq("id", acc.admission_id)
            .single(),
          supabase
            .from("student_attendance")
            .select("attendance_date,status,remarks")
            .eq("admission_id", acc.admission_id)
            .order("attendance_date", { ascending: false }),
          supabase
            .from("student_exams")
            .select("id,exam_type,exam_name,exam_date,session,remarks,result_status")
            .eq("admission_id", acc.admission_id)
            .order("exam_date", { ascending: false }),
          supabase
            .from("student_fee_ledger")
            .select("fee_month,amount_due,amount_paid,payment_date,payment_method,receipt_number,remarks")
            .eq("admission_id", acc.admission_id)
            .order("fee_month", { ascending: false }),
        ]);

        if (a.error) throw a.error;
        if (at.error) throw at.error;
        if (ex.error) throw ex.error;
        if (fe.error) throw fe.error;

        const adm = a.data as AdmissionRecord;
        setAdmission(adm);

        const resolveStorageUrl = async (value: string | null | undefined) => {
          const v = String(value || "");
          if (!v) return "";
          if (/^https?:\/\//i.test(v)) return v;
          const { data } = await supabase.storage.from("admission-documents").createSignedUrl(v, 60 * 60);
          return data?.signedUrl || "";
        };

        const [signedPhoto, signedDocument] = await Promise.all([
          resolveStorageUrl(adm?.student_photo_url),
          resolveStorageUrl(adm?.student_document_url || adm?.certificate_url),
        ]);

        setPhotoUrl(signedPhoto);
        setDocumentUrl(signedDocument);
        setAttendance((at.data || []) as AttendanceRow[]);
        const examList = (ex.data || []) as ExamRow[];
        setExams(examList);
        setFees((fe.data || []) as FeeRow[]);

        if (examList.length) {
          const ids = examList.map((x) => x.id);
          const { data: md, error: me } = await supabase
            .from("student_exam_marks")
            .select("exam_id,subject,max_marks,obtained_marks,grade,result_status,attendance_status,remarks")
            .in("exam_id", ids);
          if (me) throw me;
          setMarks((md || []) as ExamMarkRow[]);
        }
      } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : "Student portal load nahi ho saka.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const attendanceSummary = useMemo(() => {
    const p = attendance.filter((x) => x.status === "present").length;
    const ab = attendance.filter((x) => x.status === "absent").length;
    const l = attendance.filter((x) => x.status === "leave").length;
    return {
      present: p,
      absent: ab,
      leave: l,
      total: attendance.length,
      percentage: attendance.length ? Math.round((p / attendance.length) * 100) : 0,
    };
  }, [attendance]);

  const filteredAttendance = useMemo(() => {
    if (attendanceFilter === "all") return attendance;
    return attendance.filter((a) => a.status === attendanceFilter);
  }, [attendance, attendanceFilter]);

  const feeSummary = useMemo(() => {
    const due = fees.reduce((s, x) => s + Number(x.amount_due || 0), 0);
    const paid = fees.reduce((s, x) => s + Number(x.amount_paid || 0), 0);
    const balance = Math.max(0, due - paid);
    const paidPct = due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 100;
    return { due, paid, balance, paidPct };
  }, [fees]);

  const latestExamStats = useMemo(() => {
    if (!exams.length) return null;
    return {
      exam: exams[0],
      ...computeExamStats(exams[0], marks),
    };
  }, [exams, marks]);

  const studentId = useMemo(() => {
    const existing = account?.student_id || admission?.student_id;
    if (existing) return existing;
    const name = String(admission?.student_name || "STU")
      .replace(/[^a-z]/gi, "")
      .slice(0, 3)
      .toUpperCase()
      .padEnd(3, "X");
    const dob = String(admission?.date_of_birth || "");
    const d = dob ? new Date(dob) : null;
    const mm = d && !Number.isNaN(d.getTime()) ? String(d.getMonth() + 1).padStart(2, "0") : "00";
    const yy = d && !Number.isNaN(d.getTime()) ? String(d.getFullYear()).slice(-2) : "00";
    return `MMBB${name}${mm}${yy}`;
  }, [account, admission]);

  const studentAddress = useMemo(() => {
    if (!admission) return "—";
    return (
      [admission.village_city || admission.city, admission.post_office, admission.district, admission.pin_code]
        .filter(Boolean)
        .join(", ") ||
      admission.full_address ||
      admission.address ||
      "—"
    );
  }, [admission]);

  const initials = useMemo(() => {
    return String(admission?.student_name || "ST")
      .split(/\s+/)
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [admission]);

  function idCardHtml() {
    const photo = photoUrl
      ? `<img class="photo" src="${esc(photoUrl)}">`
      : `<div class="ph">${esc(initials)}</div>`;
    return `<div class="idcard"><div class="idtop"><img src="${esc(brandLogo)}"><div><div class="urdu">مدرسہ مجمع البحرین بیجول</div><h1>Madrasa Majmaul Bahrain Bijol</h1></div></div><div class="idbody">${photo}<div><div class="idname">${esc(admission?.student_name)}</div><div style="color:#08783b;font-weight:900;margin-top:4px">${esc(studentId)}</div><div class="idline"><div><small>Date of Birth</small><br><strong>${esc(formatDate(admission?.date_of_birth))}</strong></div><div><small>Course</small><br><strong>${esc(admission?.course || "—")}</strong></div><div><small>Father / Guardian</small><br><strong>${esc(admission?.father_name || admission?.guardian_name || "—")}</strong></div><div><small>Mobile</small><br><strong>${esc(admission?.mobile || "—")}</strong></div><div class="address"><small>Address</small><br><strong>${esc(studentAddress)}</strong></div></div></div></div><div class="idfoot"><span>Issued by Madrasa Administration</span><span>Admission Year: ${admission?.admission_year || new Date(admission?.created_at || Date.now()).getFullYear()}</span></div></div>`;
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  function openPrint(title:string,html:string){
    const isId=title.toLowerCase().includes("id card");
    if(!isId&&title.toLowerCase().includes("marksheet")){openMarksheetPrint(html,title);return;}
    const w=window.open("","_blank","width=1100,height=900");if(!w)return;
    const css=isId?`
      *{box-sizing:border-box}html,body{margin:0;padding:0;background:#f3f5f4;color:#17231c;font-family:Arial,Helvetica,sans-serif}
      .id-page{width:210mm;min-height:297mm;margin:0 auto;padding:12mm 0;display:flex;align-items:flex-start;justify-content:center;background:#fff}
      .idcard{width:4in;height:2.5in;margin:0;overflow:hidden;isolation:isolate;border:1px solid #b8d9c4;border-radius:.16in;clip-path:inset(0 round .16in);background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.10)}
      .idtop{height:.72in;background:linear-gradient(135deg,#043b20,#0b9147);color:#fff;padding:.08in .14in;display:flex;align-items:center;gap:.10in}
      .idtop img{width:.48in;height:.48in;object-fit:contain;background:#fff;border-radius:50%;padding:2px}
      .idtop h1{margin:0;font-size:9px;line-height:1.12;font-weight:900;letter-spacing:.01em}.idtop .urdu{font-size:18px;font-weight:900;line-height:1.05;margin:0 0 2px}
      .idbody{height:1.40in;padding:.10in .14in;display:grid;grid-template-columns:.78in minmax(0,1fr);gap:.14in}
      .photo{width:.72in;height:.90in;object-fit:cover;border:2px solid #d8f0e0;border-radius:7px}.ph{width:.72in;height:.90in;background:#eaf7ee;color:#08783b;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;border-radius:7px}
      .idname{font-size:15px;font-weight:900;line-height:1.05}.idline{display:grid;grid-template-columns:1fr 1fr;gap:3px 8px;margin-top:4px}.idline div{min-width:0;border-bottom:1px solid #dce8e0;padding-bottom:2px;line-height:1.05}.idline small{font-size:6px;color:#64756b}.idline strong{font-size:7px;display:block;white-space:normal;overflow-wrap:anywhere}.idline .address{grid-column:1/-1}
      .idfoot{height:.38in;background:#eef8f2;padding:.07in .14in;display:flex;justify-content:space-between;gap:8px;font-size:6px;color:#52665b;border-radius:0 0 .14in .14in}
      @page{size:A4 portrait;margin:0}@media print{html,body{width:210mm;height:297mm;background:#fff}.id-page{width:210mm;height:297mm;min-height:297mm;padding:12mm 0}.idcard{box-shadow:none!important;border-radius:.16in!important;clip-path:inset(0 round .16in)!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    `:`*{box-sizing:border-box}body{margin:0;background:#eef3f0;color:#17231c;font-family:Arial,Helvetica,sans-serif}.sheet{width:190mm;min-height:267mm;margin:8mm auto;background:#fff;border:1px solid #aabbb0;padding:9mm}@media print{@page{size:A4 portrait;margin:8mm}body{background:#fff}.sheet{width:auto;min-height:auto;margin:0;border:0;padding:4mm}}`;
    w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${isId?`<div class="id-page">${html}</div>`:`<div class="sheet">${html}</div>`}<script>window.onload=function(){setTimeout(function(){window.print()},250)};<\/script></body></html>`);
    w.document.close();
  }

  async function downloadPdf(html:string,fileName:string){
    if(fileName.toLowerCase().includes("marksheet")){setBusy(fileName);try{await downloadMarksheetPdf(html,fileName);}catch(e){console.error(e);alert("PDF download failed. Print option se Save as PDF use kar sakte hain.");}finally{setBusy("");}return;}
    setBusy(fileName);let holder:HTMLDivElement|null=null;try{const mod=await import("jspdf"),cm=await import("html2canvas");holder=document.createElement("div");holder.style.position="fixed";holder.style.left="-10000px";holder.style.top="0";holder.style.width="794px";holder.style.background="#fff";holder.innerHTML=`<div style="width:794px;min-height:1123px;background:#fff;padding:34px;font-family:Arial,Helvetica,sans-serif">${html}</div>`;document.body.appendChild(holder);const canvas=await cm.default(holder,{scale:2,useCORS:true,backgroundColor:"#fff"});const pdf=new mod.jsPDF({orientation:"portrait",unit:"mm",format:"a4"});const margin=8,w=210-margin*2,h=canvas.height*w/canvas.width;pdf.addImage(canvas.toDataURL("image/jpeg",.94),"JPEG",margin,margin,w,Math.min(h,281));pdf.save(fileName);}catch(e){console.error(e);alert("PDF download failed. Print option se Save as PDF use kar sakte hain.");}finally{if(holder?.parentNode)holder.parentNode.removeChild(holder);setBusy("");}
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function resultHtml(exam:any){
    const rows = marks.filter((m) => m.exam_id === exam.id);
    return marksheetPrintHtml(
      {
        student_name: admission?.student_name,
        student_id: studentId,
        father_name: admission?.father_name,
        guardian_name: admission?.guardian_name,
        course: admission?.course,
        date_of_birth: admission?.date_of_birth,
        application_number: admission?.application_number,
      },
      {
        exam_name: exam.exam_name,
        exam_date: exam.exam_date,
        session: exam.session,
        remarks: exam.remarks,
        result_status: exam.result_status,
        student_exam_marks: rows,
      },
      photoUrl
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function receiptHtml(row:any){
    return `<div class="r"><div class="rh"><img src="${esc(brandLogo)}"><div><div class="ru">مدرسہ مجمع البحرین بیجول</div><div class="rh1">MADRASA MAJMAUL BAHRAIN BIJOL</div><div class="sub">OFFICIAL FEE RECEIPT</div></div></div><div class="rt">FEE RECEIPT</div><div class="rn"><span>Receipt No.</span><b>${esc(row.receipt_number || "—")}</b></div><div class="rg"><div class="cell"><div class="lab">Payment Date</div><div class="val">${esc(formatDate(row.payment_date))}</div></div><div class="cell"><div class="lab">Fee Month</div><div class="val">${esc(formatDate(row.fee_month))}</div></div></div><div class="section">STUDENT DETAILS</div><div class="line"><span>Student Name</span><b>${esc(admission?.student_name)}</b></div><div class="line"><span>Student ID</span><b>${esc(studentId)}</b></div><div class="line"><span>Father / Guardian</span><b>${esc(admission?.father_name || admission?.guardian_name || "—")}</b></div><div class="line"><span>Course</span><b>${esc(admission?.course || "—")}</b></div><div class="paid"><span>AMOUNT PAID</span><b>${money(row.amount_paid)}</b></div><div class="line"><span>Payment Method</span><b>${esc(row.payment_method || "Cash")}</b></div><div class="line"><span>Amount Due</span><b>${money(row.amount_due)}</b></div>${row.remarks ? `<div class="line"><span>Remarks</span><b>${esc(row.remarks)}</b></div>` : ""}<div class="thanks">Thank you for your payment.<br>Official receipt • Madrasa Majmaul Bahrain Bijol</div><div class="sig">Authorized Signature</div></div>`;
  }

  const feeReceiptStyles = `*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#17231c}.r{width:72mm;margin:0 auto;background:#fff;padding:4mm;border:1px solid #9fb8aa;border-radius:3mm}.rh{display:flex;align-items:center;gap:2.5mm;border-bottom:.5mm solid #08733b;padding-bottom:2.5mm}.rh img{width:12mm;height:12mm;object-fit:contain}.ru{font-size:11px;font-weight:900;color:#075c2d;line-height:1.1}.rh1{font-size:8px;font-weight:900;color:#075c2d;margin-top:1mm}.sub{font-size:6.5px;color:#64756b;font-weight:900;margin-top:1mm;letter-spacing:.08em}.rt{margin:3mm 0 2mm;text-align:center;font-size:11px;font-weight:900;letter-spacing:.12em;color:#075c2d}.rn{display:flex;justify-content:space-between;gap:3mm;padding:2.2mm 0;border-bottom:.3mm dashed #b9c9bf;font-size:7px;color:#68776f}.rn b{font-size:8px;color:#075c2d}.rg{display:grid;grid-template-columns:1fr 1fr;border-bottom:.3mm solid #d7e1da}.cell{padding:2.2mm 0}.cell+.cell{border-left:.3mm solid #d7e1da;padding-left:3mm}.lab{font-size:6.5px;color:#68776f;text-transform:uppercase;font-weight:900}.val{font-size:8px;font-weight:800;margin-top:1mm;overflow-wrap:anywhere}.section{font-size:6.5px;letter-spacing:.12em;color:#075c2d;font-weight:900;margin:3mm 0 1mm}.line{display:flex;justify-content:space-between;gap:3mm;padding:1.7mm 0;border-bottom:.2mm solid #edf1ee}.line span{font-size:7px;color:#68776f}.line b{font-size:8px;text-align:right;max-width:64%;overflow-wrap:anywhere}.paid{margin:3mm 0;padding:3mm;background:#edf8f1;border:.3mm solid #b9dec7;border-radius:2mm;display:flex;justify-content:space-between;align-items:center}.paid span{font-size:8px;font-weight:900;color:#356048}.paid b{font-size:14px;color:#075c2d}.thanks{text-align:center;font-size:6.5px;color:#718078;line-height:1.5;padding-top:3mm}.sig{margin-top:9mm;border-top:.3mm solid #78857d;padding-top:1.5mm;text-align:right;font-size:6.5px;color:#68736d}@media print{html,body{width:80mm!important;background:#fff!important}.r{width:72mm!important;margin:0 auto!important;border:0!important;border-radius:0!important;padding:4mm!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;

  function openFeeReceipt(row: FeeRow) {
    const w = window.open("", "_blank", "width=430,height=760");
    if (!w) {
      alert("Please allow pop-ups for the receipt.");
      return;
    }
    w.document.open();
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>Fee Receipt - ${esc(row.receipt_number || "Receipt")}</title><style>${feeReceiptStyles}@page{size:80mm 150mm;margin:4mm}</style></head><body>${receiptHtml(row)}<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},400)});<\/script></body></html>`
    );
    w.document.close();
  }

  async function downloadFeeReceipt(row: FeeRow) {
    setBusy(`fee-${row.fee_month}`);
    let holder: HTMLDivElement | null = null;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");
      holder = document.createElement("div");
      holder.style.position = "fixed";
      holder.style.left = "-10000px";
      holder.style.top = "0";
      holder.style.width = "302px";
      holder.style.background = "#fff";
      holder.innerHTML = receiptHtml(row);
      document.body.appendChild(holder);
      const canvas = await html2canvas(holder.firstElementChild as HTMLElement, {
        scale: 4,
        useCORS: true,
        backgroundColor: "#fff",
        logging: false,
      });
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [80, 150],
        compress: true,
      });
      const width = 72;
      const height = Math.min(142, (canvas.height * width) / canvas.width);
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 4, 4, width, height, undefined, "FAST");
      const name = String(admission?.student_name || "Student")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      pdf.save(
        `Fee-Receipt-${name || "Student"}-${String(row.receipt_number || "MMBB").replace(/[^a-z0-9-]/gi, "-")}.pdf`
      );
    } catch (e) {
      console.error(e);
      alert("PDF download failed. Print option se Save as PDF use kar sakte hain.");
    } finally {
      if (holder?.parentNode) holder.parentNode.removeChild(holder);
      setBusy("");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#041D15] text-white">
        <div className="rounded-3xl border border-white/15 bg-white/10 px-10 py-8 text-center backdrop-blur-xl">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-300/30 border-t-amber-300" />
          <p className="mt-4 text-sm font-bold tracking-wide text-emerald-100">
            Loading your Academic Portal...
          </p>
        </div>
      </main>
    );
  }

  if (error || !admission || !account) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F8F6] p-6">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-black text-slate-900">Student Portal</h1>
          <p className="mt-3 text-sm font-semibold text-red-600">{error || "Student record not found."}</p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-black text-white"
          >
            Back to Login
          </Link>
        </div>
      </main>
    );
  }

  const tabs: { id: TabKey; label: string; icon: typeof FiHome }[] = [
    { id: "overview", label: "Overview", icon: FiHome },
    { id: "results", label: "Results", icon: FiAward },
    { id: "fees", label: "Fees", icon: FiCreditCard },
    { id: "attendance", label: "Attendance", icon: FiCalendar },
    { id: "id-card", label: "ID Card", icon: FiShield },
    { id: "profile", label: "Profile", icon: FiUser },
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F6F8F6] pb-24 text-slate-900 md:pb-10">
      {/* STICKY TOP SANCTUARY HEADER */}
      <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-[#041D15] text-white shadow-md print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-0.5 shadow ring-2 ring-emerald-500/30">
              <img src={brandLogo} alt="MMBB Logo" className="h-full w-full object-contain" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                Student Portal
              </p>
              <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
                {admission.student_name}
              </h1>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-full bg-white/10 p-1 lg:flex">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active ? "bg-amber-400 text-emerald-950 shadow-sm" : "text-emerald-100 hover:bg-white/10"
                  }`}
                >
                  <Icon className="text-xs" /> {t.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 sm:inline-flex"
            >
              Website
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 sm:inline-flex sm:items-center sm:gap-1"
            >
              <FiPrinter /> Print
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/90 px-3 py-2 text-xs font-extrabold text-white shadow hover:bg-rose-600"
            >
              <FiLogOut /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        {/* EXECUTIVE STUDENT HERO BANNER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#041D15] via-[#062B1F] to-[#0B3D2C] p-5 text-white shadow-xl sm:p-7">
          <div className="d2-geo-grid pointer-events-none absolute inset-0" />
          <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={admission.student_name}
                    className="h-20 w-18 rounded-2xl border-2 border-amber-300/70 object-cover shadow-lg sm:h-24 sm:w-20"
                  />
                ) : (
                  <div className="flex h-20 w-18 items-center justify-center rounded-2xl border-2 border-amber-300/50 bg-white/10 text-xl font-black text-amber-300 sm:h-24 sm:w-20">
                    {initials}
                  </div>
                )}
                <span
                  title="Verified Student"
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-xs font-black text-emerald-950 ring-2 ring-[#041D15]"
                >
                  ✓
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-arabic text-lg font-bold text-amber-300 sm:text-xl" dir="rtl">
                  اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ
                </p>
                <h2 className="mt-0.5 truncate text-xl font-black tracking-tight sm:text-3xl">
                  {admission.student_name}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-lg bg-amber-400 px-2.5 py-0.5 font-mono font-black text-emerald-950">
                    {studentId}
                  </span>
                  {admission.course && (
                    <span className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-0.5 font-bold text-emerald-100">
                      <FiBookOpen className="mr-1 inline text-[11px]" />
                      {admission.course}
                    </span>
                  )}
                  <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-200">
                    Session {admission.admission_year || new Date(admission.created_at).getFullYear()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setActiveTab("id-card")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/20"
              >
                <FiShield /> Digital ID Card
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("results")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-black text-emerald-950 shadow hover:bg-amber-300"
              >
                <FiAward /> Marksheets
              </button>
            </div>
          </div>
        </section>

        {/* MOBILE / TABLET SECTION PILLS */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1 lg:hidden print:hidden">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#041D15] text-amber-300 shadow"
                    : "border border-slate-200 bg-white text-slate-700"
                }`}
              >
                <Icon /> {t.label}
              </button>
            );
          })}
        </div>

        {/* 4 EXECUTIVE KPI CARDS */}
        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab("attendance")}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Attendance</p>
              <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                <FiCalendar className="text-sm" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-black text-emerald-800 sm:text-3xl">
              {attendanceSummary.percentage}%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${attendanceSummary.percentage}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              {attendanceSummary.present} P · {attendanceSummary.absent} A · {attendanceSummary.leave} L
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("results")}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Latest Result</p>
              <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
                <FiAward className="text-sm" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              {latestExamStats && latestExamStats.max > 0
                ? `${latestExamStats.pct.toFixed(1)}%`
                : `${exams.length}`}
            </p>
            <p className="mt-1 truncate text-[11px] font-bold text-emerald-700">
              {latestExamStats
                ? `${latestExamStats.exam.exam_name} · ${latestExamStats.finalStatus}`
                : "No published exams yet"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">{exams.length} total exam records</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("fees")}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Fee Balance</p>
              <span className="rounded-lg bg-slate-100 p-1.5 text-slate-700">
                <FiCreditCard className="text-sm" />
              </span>
            </div>
            <p
              className={`mt-2 text-2xl font-black sm:text-3xl ${
                feeSummary.balance > 0 ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              {money(feeSummary.balance)}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${feeSummary.paidPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              Paid {money(feeSummary.paid)} of {money(feeSummary.due)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Portal Status</p>
              <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                <FiCheckCircle className="text-sm" />
              </span>
            </div>
            <p className="mt-2 text-xl font-black text-emerald-800 sm:text-2xl">Active &amp; Verified</p>
            <p className="mt-1 truncate text-[11px] font-semibold text-slate-500">
              App No: {admission.application_number || "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Joined {formatDate(admission.approved_at || admission.created_at)}
            </p>
          </button>
        </section>

        {/* TAB 1: OVERVIEW SNAPSHOT */}
        {activeTab === "overview" && (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            {/* LATEST EXAM CARD */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-700">
                    Academic Snapshot
                  </p>
                  <h3 className="mt-1 text-lg font-black text-slate-900 sm:text-xl">
                    Latest Examination Result
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("results")}
                  className="text-xs font-extrabold text-emerald-800 hover:underline"
                >
                  View All →
                </button>
              </div>

              {latestExamStats ? (
                <div className="mt-4 rounded-2xl border border-emerald-100 bg-[#F8FBF9] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-emerald-700">
                        {latestExamStats.exam.exam_type || "Examination"}
                      </p>
                      <h4 className="text-lg font-black text-slate-900">
                        {latestExamStats.exam.exam_name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {formatDate(latestExamStats.exam.exam_date)}
                        {latestExamStats.exam.session ? ` · ${latestExamStats.exam.session}` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-black ${
                        latestExamStats.finalStatus === "PASS"
                          ? "bg-emerald-100 text-emerald-800"
                          : latestExamStats.finalStatus === "INCOMPLETE"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {latestExamStats.finalStatus}
                    </span>
                  </div>

                  {latestExamStats.rows.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {latestExamStats.rows.slice(0, 5).map((m, idx) => {
                        const absent =
                          String(m.attendance_status || "").toLowerCase() === "absent" ||
                          String(m.result_status || "").toLowerCase() === "absent";
                        const p =
                          Number(m.max_marks) && !absent
                            ? Math.min(100, Math.round((Number(m.obtained_marks || 0) / Number(m.max_marks)) * 100))
                            : 0;
                        return (
                          <div key={`${m.subject}-${idx}`} className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-slate-800">{m.subject}</span>
                              <span className="text-emerald-800">
                                {absent ? "AB (Absent)" : `${m.obtained_marks} / ${m.max_marks} (${p}%)`}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${absent ? "bg-amber-400" : "bg-emerald-600"}`}
                                style={{ width: `${absent ? 100 : p}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openPrint(`${latestExamStats.exam.exam_name} Marksheet`, resultHtml(latestExamStats.exam))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-50"
                    >
                      <FiPrinter /> Print Marksheet
                    </button>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        downloadPdf(
                          resultHtml(latestExamStats.exam),
                          `${admission.student_name.replace(/[^a-z0-9]+/gi, "_")}_${latestExamStats.exam.exam_name.replace(/[^a-z0-9]+/gi, "_")}_Marksheet.pdf`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <FiDownload /> {busy.includes("Marksheet") ? "Preparing..." : "Download PDF"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
                  No examination results published yet.
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: RECENT ATTENDANCE & RECENT FEES */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-slate-900">Recent Attendance</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("attendance")}
                    className="text-xs font-extrabold text-emerald-800 hover:underline"
                  >
                    Full Log →
                  </button>
                </div>
                {attendance.length ? (
                  <div className="mt-3 space-y-2">
                    {attendance.slice(0, 5).map((r, i) => (
                      <div
                        key={`${r.attendance_date}-${i}`}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-bold text-slate-800">{formatDate(r.attendance_date)}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            r.status === "present"
                              ? "bg-emerald-100 text-emerald-800"
                              : r.status === "absent"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">No attendance records published yet.</p>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-slate-900">Fee Ledger Summary</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("fees")}
                    className="text-xs font-extrabold text-emerald-800 hover:underline"
                  >
                    All Receipts →
                  </button>
                </div>
                {fees.length ? (
                  <div className="mt-3 space-y-2">
                    {fees.slice(0, 3).map((f, i) => {
                      const bal = Math.max(0, Number(f.amount_due || 0) - Number(f.amount_paid || 0));
                      return (
                        <div
                          key={`${f.fee_month}-${i}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                        >
                          <div>
                            <p className="font-extrabold text-slate-900">{formatDate(f.fee_month)}</p>
                            <p className="text-[11px] text-slate-500">
                              Paid {money(f.amount_paid)} · Balance{" "}
                              <span className={bal > 0 ? "font-bold text-rose-700" : "font-bold text-emerald-700"}>
                                {money(bal)}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openFeeReceipt(f)}
                            className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
                          >
                            Receipt
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">No fee records published yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RESULTS & MARKSHEETS */}
        {activeTab === "results" && (
          <section id="results" className="mt-6 space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-xs font-black uppercase tracking-[2px] text-emerald-700">
                Academic Examinations
              </p>
              <h2 className="mt-1 text-2xl font-black text-slate-900">Examinations &amp; Marksheets</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                View subject-wise marks, percentages, grades, and download your official A4 Madrasa Marksheet PDF. Absent subjects show as AB (Incomplete).
              </p>
            </div>

            {exams.length ? (
              exams.map((exam) => {
                const { rows, max, got, pct, finalStatus } = computeExamStats(exam, marks);
                return (
                  <article key={exam.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-black uppercase text-emerald-800">
                            {exam.exam_type || "Exam"}
                          </span>
                          <span
                            className={`rounded-full px-3 py-0.5 text-[11px] font-black ${
                              finalStatus === "PASS"
                                ? "bg-emerald-100 text-emerald-800"
                                : finalStatus === "INCOMPLETE"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {finalStatus}
                          </span>
                        </div>
                        <h3 className="mt-2 text-xl font-black text-slate-900">{exam.exam_name}</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDate(exam.exam_date)} {exam.session ? `· Session ${exam.session}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openPrint(`${exam.exam_name} Marksheet`, resultHtml(exam))}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-4 py-2.5 text-xs font-black text-emerald-800 hover:bg-emerald-50 sm:text-sm"
                        >
                          <FiPrinter /> Print Marksheet
                        </button>
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() =>
                            downloadPdf(
                              resultHtml(exam),
                              `${admission.student_name.replace(/[^a-z0-9]+/gi, "_")}_${exam.exam_name.replace(/[^a-z0-9]+/gi, "_")}_Marksheet.pdf`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-black text-white shadow hover:bg-emerald-700 disabled:opacity-60 sm:text-sm"
                        >
                          <FiDownload /> {busy.includes("Marksheet") ? "Preparing PDF..." : "Download Marksheet PDF"}
                        </button>
                      </div>
                    </div>

                    {rows.length ? (
                      <>
                        {/* MOBILE COMPACT SCORE CARDS */}
                        <div className="mt-4 grid gap-2.5 sm:hidden">
                          {rows.map((m, i) => {
                            const absent =
                              String(m.attendance_status || "").toLowerCase() === "absent" ||
                              String(m.result_status || "").toLowerCase() === "absent";
                            const p =
                              Number(m.max_marks) && !absent
                                ? (Number(m.obtained_marks || 0) / Number(m.max_marks)) * 100
                                : 0;
                            return (
                              <div
                                key={`${exam.id}-mob-${i}`}
                                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
                              >
                                <div>
                                  <p className="text-sm font-extrabold text-slate-900">{m.subject}</p>
                                  <p className="text-[11px] font-semibold text-slate-500">
                                    Full: {m.max_marks} · Grade: {absent ? "AB" : m.grade || grade(p)}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-base font-black text-emerald-800">
                                    {absent ? "AB" : m.obtained_marks}
                                  </p>
                                  <p className="text-[11px] font-bold text-slate-600">
                                    {absent ? "Absent" : `${p.toFixed(1)}%`}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* DESKTOP TABLE */}
                        <div className="mt-5 hidden overflow-x-auto sm:block">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="bg-[#041D15] text-white">
                                <th className="rounded-tl-xl px-4 py-3">Subject</th>
                                <th className="px-4 py-3">Full Marks</th>
                                <th className="px-4 py-3">Obtained</th>
                                <th className="px-4 py-3">%</th>
                                <th className="px-4 py-3">Grade</th>
                                <th className="rounded-tr-xl px-4 py-3">Result</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((m, i) => {
                                const absent =
                                  String(m.attendance_status || "").toLowerCase() === "absent" ||
                                  String(m.result_status || "").toLowerCase() === "absent";
                                const p =
                                  Number(m.max_marks) && !absent
                                    ? (Number(m.obtained_marks || 0) / Number(m.max_marks)) * 100
                                    : 0;
                                return (
                                  <tr key={`${exam.id}-${i}`} className="border-b border-slate-100">
                                    <td className="px-4 py-3 font-bold text-slate-900">{m.subject}</td>
                                    <td className="px-4 py-3">{m.max_marks}</td>
                                    <td className="px-4 py-3 font-black">{absent ? "AB" : m.obtained_marks}</td>
                                    <td className="px-4 py-3 font-bold">{absent ? "—" : `${p.toFixed(1)}%`}</td>
                                    <td className="px-4 py-3">{absent ? "AB" : m.grade || grade(p)}</td>
                                    <td className="px-4 py-3 font-black">
                                      {absent ? "Absent" : m.result_status || (p >= 40 ? "Pass" : "Fail")}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <Field label="Total Full Marks" value={max} />
                          <Field label="Total Obtained" value={got} />
                          <Field label="Percentage" value={max ? `${pct.toFixed(2)}%` : "—"} />
                          <Field label="Final Result" value={finalStatus} />
                        </div>
                      </>
                    ) : (
                      <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
                        Marks have not been published for this examination yet.
                      </p>
                    )}
                  </article>
                );
              })
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No examination results have been published yet.
              </div>
            )}
          </section>
        )}

        {/* TAB 3: FEE LEDGER */}
        {activeTab === "fees" && (
          <section id="fees" className="mt-6 space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-xs font-black uppercase tracking-[2px] text-emerald-700">
                  Fee Ledger &amp; Receipts
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">Monthly Fee History</h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  View monthly dues, paid amounts, and download official 80mm fee receipts.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                  <b className="block text-slate-500">Due</b>
                  <span className="font-black text-slate-900">{money(feeSummary.due)}</span>
                </div>
                <div className="rounded-xl bg-emerald-50 px-3 py-2.5">
                  <b className="block text-emerald-700">Paid</b>
                  <span className="font-black text-emerald-800">{money(feeSummary.paid)}</span>
                </div>
                <div className="rounded-xl bg-rose-50 px-3 py-2.5">
                  <b className="block text-rose-700">Balance</b>
                  <span className="font-black text-rose-700">{money(feeSummary.balance)}</span>
                </div>
              </div>
            </div>

            {fees.length ? (
              <>
                {/* MOBILE FEE CARDS */}
                <div className="grid gap-3 md:hidden">
                  {fees.map((r, i) => {
                    const bal = Math.max(0, Number(r.amount_due || 0) - Number(r.amount_paid || 0));
                    return (
                      <article key={`${r.fee_month}-mob-${i}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-black text-slate-900">{formatDate(r.fee_month)}</p>
                            <p className="text-[11px] font-semibold text-slate-500">
                              Receipt: {r.receipt_number || "—"} · {r.payment_method || "—"}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                              bal === 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {bal === 0 ? "PAID" : `BAL ${money(bal)}`}
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                          <div>
                            <span className="block text-[10px] text-slate-500">Due</span>
                            <b>{money(r.amount_due)}</b>
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500">Paid</span>
                            <b className="text-emerald-700">{money(r.amount_paid)}</b>
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500">Date</span>
                            <b>{formatDate(r.payment_date)}</b>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openFeeReceipt(r)}
                            className="rounded-xl border border-emerald-200 py-2 text-xs font-black text-emerald-800"
                          >
                            Print Receipt
                          </button>
                          <button
                            type="button"
                            disabled={!!busy}
                            onClick={() => downloadFeeReceipt(r)}
                            className="rounded-xl bg-emerald-800 py-2 text-xs font-black text-white disabled:opacity-60"
                          >
                            {busy === `fee-${r.fee_month}` ? "Preparing..." : "Download PDF"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* DESKTOP FEE TABLE */}
                <div className="hidden overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm md:block">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead>
                      <tr className="bg-[#041D15] text-white">
                        <th className="px-4 py-3.5">Month</th>
                        <th className="px-4 py-3.5">Due</th>
                        <th className="px-4 py-3.5">Paid</th>
                        <th className="px-4 py-3.5">Balance</th>
                        <th className="px-4 py-3.5">Payment Date</th>
                        <th className="px-4 py-3.5">Method</th>
                        <th className="px-4 py-3.5">Receipt No.</th>
                        <th className="px-4 py-3.5">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fees.map((r, i) => {
                        const bal = Math.max(0, Number(r.amount_due || 0) - Number(r.amount_paid || 0));
                        return (
                          <tr key={`${r.fee_month}-${i}`} className="border-b border-slate-100">
                            <td className="px-4 py-3.5 font-bold">{formatDate(r.fee_month)}</td>
                            <td className="px-4 py-3.5">{money(r.amount_due)}</td>
                            <td className="px-4 py-3.5 font-black text-emerald-700">{money(r.amount_paid)}</td>
                            <td className="px-4 py-3.5 font-black text-rose-700">{money(bal)}</td>
                            <td className="px-4 py-3.5">{formatDate(r.payment_date)}</td>
                            <td className="px-4 py-3.5">{r.payment_method || "—"}</td>
                            <td className="px-4 py-3.5 font-mono text-xs">{r.receipt_number || "—"}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => openFeeReceipt(r)}
                                  className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-black text-emerald-800 hover:bg-emerald-50"
                                >
                                  Print
                                </button>
                                <button
                                  type="button"
                                  disabled={!!busy}
                                  onClick={() => downloadFeeReceipt(r)}
                                  className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {busy === `fee-${r.fee_month}` ? "..." : "PDF"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No fee records have been published yet.
              </div>
            )}
          </section>
        )}

        {/* TAB 4: ATTENDANCE */}
        {activeTab === "attendance" && (
          <section id="attendance" className="mt-6 space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-[2px] text-emerald-700">
                    Attendance Record
                  </p>
                  <h2 className="mt-1 text-2xl font-black text-slate-900">
                    {attendanceSummary.percentage}% Overall Attendance
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "present", "absent", "leave"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAttendanceFilter(st)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold capitalize transition ${
                        attendanceFilter === st
                          ? "bg-[#041D15] text-amber-300"
                          : "border border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <FiCheckCircle className="mx-auto text-lg text-emerald-700" />
                  <p className="mt-1 text-xl font-black text-emerald-900">{attendanceSummary.present}</p>
                  <p className="text-[11px] font-bold text-emerald-700">Present</p>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
                  <FiXCircle className="mx-auto text-lg text-rose-700" />
                  <p className="mt-1 text-xl font-black text-rose-900">{attendanceSummary.absent}</p>
                  <p className="text-[11px] font-bold text-rose-700">Absent</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                  <FiClock className="mx-auto text-lg text-amber-700" />
                  <p className="mt-1 text-xl font-black text-amber-900">{attendanceSummary.leave}</p>
                  <p className="text-[11px] font-bold text-amber-700">Leave</p>
                </div>
              </div>
            </div>

            {filteredAttendance.length ? (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAttendance.map((r, i) => (
                  <div
                    key={`${r.attendance_date}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <p className="text-sm font-black text-slate-900">{formatDate(r.attendance_date)}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{r.remarks || "Regular day"}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-black uppercase ${
                        r.status === "present"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "absent"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No attendance entries found for this filter.
              </div>
            )}
          </section>
        )}

        {/* TAB 5: DIGITAL ID CARD */}
        {activeTab === "id-card" && (
          <section id="id-card" className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[.2em] text-emerald-700">
                  Official Identity
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">Student Digital ID Card</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openPrint("Student ID Card", idCardHtml())}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-black text-white shadow hover:bg-emerald-700 sm:text-sm"
                >
                  <FiPrinter /> Print ID Card
                </button>
                <button
                  type="button"
                  onClick={() => openPrint("Student ID Card", idCardHtml())}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-xs font-black text-emerald-800 hover:bg-emerald-50 sm:text-sm"
                >
                  <FiDownload /> Save PDF
                </button>
              </div>
            </div>

            <div className="mx-auto mt-6 max-w-3xl overflow-hidden rounded-3xl border border-emerald-200 shadow-2xl">
              <div className="flex items-center gap-4 bg-gradient-to-r from-[#041D15] via-emerald-900 to-emerald-700 p-5 text-white">
                <img
                  src={brandLogo}
                  className="h-16 w-16 rounded-full bg-white p-1 object-contain sm:h-20 sm:w-20"
                  alt="Madrasa logo"
                />
                <div>
                  <p className="font-arabic text-xl font-bold leading-tight text-amber-300 sm:text-2xl">
                    مدرسہ مجمع البحرین بیجول
                  </p>
                  <p className="mt-0.5 text-sm font-black text-white sm:text-base">
                    Madrasa Majmaul Bahrain Bijol
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-200">
                    Official Student Identity Card
                  </p>
                </div>
              </div>

              <div className="grid gap-5 bg-white p-5 sm:grid-cols-[170px_1fr] sm:p-6">
                <div className="flex justify-center">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      className="h-48 w-40 rounded-2xl border-4 border-emerald-50 object-cover shadow-md"
                      alt="Student"
                    />
                  ) : (
                    <div className="flex h-48 w-40 items-center justify-center rounded-2xl bg-emerald-50 text-4xl font-black text-emerald-700">
                      {initials}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-slate-900 sm:text-3xl">
                    {admission.student_name}
                  </h3>
                  <p className="mt-1 font-mono text-sm font-black text-emerald-700">{studentId}</p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Date of Birth</p>
                      <p className="text-sm font-bold text-slate-900">
                        {formatDate(admission.date_of_birth)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Course</p>
                      <p className="text-sm font-bold text-slate-900">{admission.course || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">
                        Father / Guardian
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {admission.father_name || admission.guardian_name || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Mobile</p>
                      <p className="text-sm font-bold text-slate-900">{admission.mobile || "—"}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] font-black uppercase text-slate-400">Address</p>
                      <p className="text-sm font-bold text-slate-900">{studentAddress}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-2 bg-emerald-50 px-5 py-3.5 text-xs font-bold text-slate-600">
                <span>Issued by Madrasa Administration</span>
                <span>
                  Admission Year: {admission.admission_year || new Date(admission.created_at).getFullYear()}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* TAB 6: COMPLETE PROFILE & DOCUMENTS */}
        {activeTab === "profile" && (
          <div id="profile" className="mt-6 space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[2px] text-emerald-700">
                    <FiLayers className="mr-1 inline" /> Complete Record
                  </p>
                  <h2 className="mt-1 text-2xl font-black text-slate-900">Student Profile</h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  Approved &amp; Active
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <Field label="Student Name" value={admission.student_name} />
                <Field label="Student ID" value={studentId} />
                <Field label="Application Number" value={admission.application_number} />
                <Field label="Date of Birth" value={formatDate(admission.date_of_birth)} />
                <Field label="Gender" value={admission.gender} />
                <Field label="Course / Programme" value={admission.course} />
                <Field label="Father's Name" value={admission.father_name} />
                <Field label="Mother's Name" value={admission.mother_name} />
                <Field label="Guardian Name" value={admission.guardian_name} />
                <Field label="Guardian Relation" value={admission.guardian_relation} />
                <Field label="Parent Occupation" value={admission.occupation} />
                <Field label="Previous Education" value={admission.previous_education} />
                <Field label="Primary Mobile" value={admission.mobile} />
                <Field label="Secondary Mobile" value={admission.contact_number_2 || admission.alternate_mobile} />
                <Field label="Email" value={admission.email} />
                <Field label="Village / Town" value={admission.village_city || admission.city} />
                <Field label="Post Office" value={admission.post_office} />
                <Field label="District" value={admission.district} />
                <Field label="State" value={admission.state} />
                <Field label="PIN Code" value={admission.pin_code} />
                <Field label="Country" value={admission.country} />
                <Field label="Full Address" value={admission.full_address || admission.address} />
                <Field label="Admission Date" value={formatDate(admission.approved_at || admission.created_at)} />
                <Field label="Status" value="Approved / Active" />
              </div>
            </section>

            <section id="documents" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5">
                <p className="text-xs font-black uppercase tracking-[2px] text-emerald-700">
                  Uploaded Files
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">Student Documents</h2>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                  <p className="flex items-center gap-2 font-black text-slate-900">
                    <FiUser /> Student Photo
                  </p>
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Student"
                      className="mt-4 h-64 w-full rounded-2xl bg-slate-50 object-contain"
                    />
                  ) : (
                    <div className="mt-4 flex h-48 items-center justify-center rounded-2xl bg-slate-50 text-xs font-bold text-slate-400">
                      Student photo not available.
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                  <p className="flex items-center gap-2 font-black text-slate-900">
                    <FiFileText /> Identity / Admission Document
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    {admission.student_document_type || admission.certificate_type || "Official Document"}
                  </p>
                  {documentUrl ? (
                    <a
                      href={documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-xs font-black text-white shadow hover:bg-emerald-700"
                    >
                      <FiDownload /> View / Download Document
                    </a>
                  ) : (
                    <p className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                      No document published yet.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* OFFICE SUPPORT FOOTER */}
        <section className="mt-7 rounded-3xl border border-amber-200/80 bg-amber-50/70 p-5 text-center sm:p-6 print:hidden">
          <p className="text-sm font-black text-amber-950">Read-Only Official Student Portal</p>
          <p className="mx-auto mt-1 max-w-2xl text-xs leading-5 text-amber-900/80">
            For corrections in profile details, marks, or fee records, please contact the Madrasa office.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-emerald-900">
            <a href="tel:+919076699707" className="inline-flex items-center gap-1 hover:underline">
              <FiPhone /> +91 9076699707
            </a>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <FiMapPin /> Bijol, Katihar, Bihar
            </span>
          </div>
        </section>
      </div>

      {/* MOBILE BOTTOM APP DOCK FOR STUDENT PORTAL */}
      <nav
        aria-label="Student portal navigation"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border border-white/15 bg-[#041D15]/95 px-2 py-2 text-white shadow-2xl backdrop-blur-xl md:hidden print:hidden"
      >
        {[tabs[0], tabs[1], tabs[2], tabs[4], tabs[5]].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={`mob-${t.id}`}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold ${
                active ? "text-amber-300" : "text-emerald-100"
              }`}
            >
              <Icon className="text-base" />
              {t.label}
            </button>
          );
        })}
      </nav>
    </main>
  );
}
