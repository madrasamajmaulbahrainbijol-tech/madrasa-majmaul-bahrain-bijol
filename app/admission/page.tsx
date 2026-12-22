"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { publicSupabase } from "../lib/supabase/public";

type FormData = {
  full_name: string;
  date_of_birth: string;
  previous_education: string;
  father_name: string;
  mother_name: string;
  guardian_name: string;
  guardian_relation: string;
  phone: string;
  alternate_phone: string;
  occupation: string;
  address: string;
  village: string;
  post_office: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  course: string;
  whatsapp_opt_in: boolean;
};

const initialFormData: FormData = {
  full_name: "",
  date_of_birth: "",
  previous_education: "",
  father_name: "",
  mother_name: "",
  guardian_name: "",
  guardian_relation: "",
  phone: "",
  alternate_phone: "",
  occupation: "",
  address: "",
  village: "",
  post_office: "",
  district: "",
  state: "",
  pincode: "",
  country: "India",
  course: "",
  whatsapp_opt_in: false,
};

const inputClass =
  "mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 font-medium text-gray-900 outline-none transition focus:border-green-600 focus:bg-white focus:ring-2 focus:ring-green-100";

function validateFile(file: File | null, photo = false) {
  if (!file) {
    throw new Error(
      photo ? "Student photo is required." : "Identity proof is required."
    );
  }

  const allowed = photo
    ? ["image/jpeg", "image/png", "image/webp"]
    : ["image/jpeg", "image/png", "image/webp", "application/pdf"];

  if (!allowed.includes(file.type)) {
    throw new Error(
      photo
        ? "Student photo must be JPG, PNG or WEBP."
        : "Identity proof must be JPG, PNG, WEBP or PDF."
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(`"${file.name}" is larger than 5 MB.`);
  }
}

function getStoragePath(folder: string, submissionId: string, file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "file";
  const fileName = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}.${extension}`;
  return `${folder}/${submissionId}/${fileName}`;
}

export default function AdmissionPage() {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [studentPhoto, setStudentPhoto] = useState<File | null>(null);
  const [identityProof, setIdentityProof] = useState<File | null>(null);
  const [identityProofType, setIdentityProofType] = useState("");
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [applicationNumber, setApplicationNumber] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  async function uploadDocument(file: File, path: string) {
    const { error } = await publicSupabase.storage
      .from("admission-documents")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      throw new Error(`Document upload failed: ${error.message}`);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    setApplicationNumber("");

    try {
      const clean: FormData = {
        ...formData,
        full_name: formData.full_name.trim(),
        date_of_birth: formData.date_of_birth.trim(),
        previous_education: formData.previous_education.trim(),
        father_name: formData.father_name.trim(),
        mother_name: formData.mother_name.trim(),
        guardian_name: formData.guardian_name.trim(),
        guardian_relation: formData.guardian_relation.trim(),
        phone: formData.phone.trim(),
        alternate_phone: formData.alternate_phone.trim(),
        occupation: formData.occupation.trim(),
        address: formData.address.trim(),
        village: formData.village.trim(),
        post_office: formData.post_office.trim(),
        district: formData.district.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        country: formData.country.trim(),
        course: formData.course.trim(),
      };

      if (!clean.full_name) throw new Error("Student name is required.");
      if (!clean.date_of_birth) throw new Error("Date of birth is required.");
      if (!clean.father_name) throw new Error("Father's name is required.");
      if (!clean.guardian_name) throw new Error("Guardian name is required.");
      if (!clean.guardian_relation)
        throw new Error("Guardian relationship is required.");
      if (!/^\d{10}$/.test(clean.phone))
        throw new Error("Please enter a valid 10-digit Mobile Number 1.");
      if (clean.alternate_phone && !/^\d{10}$/.test(clean.alternate_phone))
        throw new Error("Please enter a valid 10-digit Mobile Number 2.");
      if (!clean.address) throw new Error("Address is required.");
      if (!clean.village) throw new Error("Village / Town is required.");
      if (!clean.district) throw new Error("District is required.");
      if (!clean.state) throw new Error("State is required.");
      if (!/^\d{6}$/.test(clean.pincode))
        throw new Error("Please enter a valid 6-digit PIN code.");
      if (!clean.course) throw new Error("Please select a course.");
      if (!formData.whatsapp_opt_in) throw new Error("Please confirm WhatsApp notification consent.");
      if (!identityProofType)
        throw new Error("Please select the identity proof type.");
      if (!declarationAccepted)
        throw new Error("Please accept the declaration before submitting.");

      validateFile(studentPhoto, true);
      validateFile(identityProof, false);

      const submissionId = crypto.randomUUID();
      const generatedApplicationNumber =
        `MMBB-${new Date().getFullYear()}-${Math.floor(
          100000 + Math.random() * 900000
        )}`;

      const studentPhotoPath = getStoragePath(
        "student-photos",
        submissionId,
        studentPhoto as File
      );
      const identityProofPath = getStoragePath(
        "id-documents",
        submissionId,
        identityProof as File
      );

      const message = [
        `Application Number: ${generatedApplicationNumber}`,
        `Father's Name: ${clean.father_name}`,
        `Mother's Name: ${clean.mother_name || "Not provided"}`,
        `Guardian Name: ${clean.guardian_name}`,
        `Guardian Relationship: ${clean.guardian_relation}`,
        `Mobile Number 1: ${clean.phone}`,
        `Mobile Number 2: ${clean.alternate_phone || "Not provided"}`,
        `Parent Occupation: ${clean.occupation || "Not provided"}`,
        `Previous Education: ${clean.previous_education || "Not provided"}`,
        `Address: ${clean.address}`,
        `Village / Town: ${clean.village}`,
        `Post Office: ${clean.post_office || "Not provided"}`,
        `District: ${clean.district}`,
        `State: ${clean.state}`,
        `PIN Code: ${clean.pincode}`,
        `Country: ${clean.country || "India"}`,
        `Identity Proof Type: ${identityProofType}`,
        `Student Photo: ${studentPhotoPath}`,
        `Identity Proof: ${identityProofPath}`,
      ].join("\n");

      const { error: insertError } = await publicSupabase
        .from("admissions")
        .insert({
          id: submissionId,
          student_id: null,
          student_name: clean.full_name,
          guardian_name: clean.guardian_name,
          mobile: clean.phone,
          email: null,
          course: clean.course,
          message,
          date_of_birth: clean.date_of_birth,
          status: "new",
          whatsapp_opt_in: formData.whatsapp_opt_in,
          whatsapp_opt_in_at: formData.whatsapp_opt_in ? new Date().toISOString() : null,
        });

      if (insertError) {
        console.error("Supabase admission insert error:", insertError);
        throw new Error(insertError.message);
      }

      await uploadDocument(studentPhoto as File, studentPhotoPath);
      await uploadDocument(identityProof as File, identityProofPath);

      setApplicationNumber(generatedApplicationNumber);
      setSuccessMessage(
        "JazakAllahu Khairan! Your admission application has been submitted successfully. Please save your application number."
      );

      setFormData(initialFormData);
      setStudentPhoto(null);
      setIdentityProof(null);
      setIdentityProofType("");
      setDeclarationAccepted(false);

      document.querySelectorAll('input[type="file"]').forEach((input) => {
        (input as HTMLInputElement).value = "";
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Admission form error:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Admission form submit nahi ho saka. Please dobara try karein."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-14 text-white sm:px-6 sm:py-20">
        <div className="d2-geo-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[600px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(245,158,11,0.18) 50%, transparent 75%)" }}
        />
        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-amber-300 sm:text-sm">Online Admission</p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl md:text-6xl">
            Apply for{" "}
            <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
              Admission
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-emerald-100/85 sm:text-lg sm:leading-8">Please fill in the form below carefully. All information should be accurate.</p>
        </div>
      </section>

      <section id="apply" className="bg-[#F6F8F6] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {successMessage && (
            <div className="mb-8 rounded-3xl border border-green-200 bg-green-50 p-6 text-center shadow-sm">
              <p className="text-lg font-bold text-green-800">✅ {successMessage}</p>
              <div className="mt-4 inline-flex rounded-2xl bg-white px-6 py-4 shadow-sm">
                <span className="mr-3 font-semibold text-gray-600">Application Number:</span>
                <strong className="text-green-700">{applicationNumber}</strong>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 shadow-sm">
              <p className="font-bold">❌ {errorMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
              <div className="border-b border-gray-100 bg-green-50 px-6 py-6 sm:px-8">
                <p className="text-sm font-bold uppercase tracking-[3px] text-green-600">Section 01</p>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Student Information</h2>
                <p className="mt-1 text-sm text-gray-500">Basic student details.</p>
              </div>
              <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="font-bold text-gray-800">Student Name *</label>
                  <input name="full_name" value={formData.full_name} onChange={handleChange} required className={inputClass} placeholder="Enter student's full name" />
                </div>
                <div><label className="font-bold text-gray-800">Date of Birth *</label><input name="date_of_birth" type="date" value={formData.date_of_birth} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Previous Education</label><input name="previous_education" value={formData.previous_education} onChange={handleChange} className={inputClass} placeholder="School / Madrasa / Class" /></div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
              <div className="border-b border-gray-100 bg-green-50 px-6 py-6 sm:px-8">
                <p className="text-sm font-bold uppercase tracking-[3px] text-green-600">Section 02</p>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Parent / Guardian Information</h2>
                <p className="mt-1 text-sm text-gray-500">Family and contact details.</p>
              </div>
              <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-2">
                <div><label className="font-bold text-gray-800">Father&apos;s Name *</label><input name="father_name" value={formData.father_name} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Mother&apos;s Name</label><input name="mother_name" value={formData.mother_name} onChange={handleChange} className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Guardian Name *</label><input name="guardian_name" value={formData.guardian_name} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Relationship *</label><select name="guardian_relation" value={formData.guardian_relation} onChange={handleChange} required className={inputClass}><option value="">Select relationship</option><option value="Father">Father</option><option value="Mother">Mother</option><option value="Brother">Brother</option><option value="Uncle">Uncle</option><option value="Other">Other</option></select></div>
                <div><label className="font-bold text-gray-800">Mobile Number 1 *</label><input name="phone" type="tel" inputMode="numeric" maxLength={10} value={formData.phone} onChange={handleChange} required className={inputClass} placeholder="10-digit mobile number" /></div>
                <div><label className="font-bold text-gray-800">Mobile Number 2</label><input name="alternate_phone" type="tel" inputMode="numeric" maxLength={10} value={formData.alternate_phone} onChange={handleChange} className={inputClass} placeholder="Optional" /></div>
                <div className="md:col-span-2"><label className="font-bold text-gray-800">Parent Occupation</label><input name="occupation" value={formData.occupation} onChange={handleChange} className={inputClass} placeholder="Occupation" /></div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
              <div className="border-b border-gray-100 bg-green-50 px-6 py-6 sm:px-8">
                <p className="text-sm font-bold uppercase tracking-[3px] text-green-600">Section 03</p>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Address Information</h2>
                <p className="mt-1 text-sm text-gray-500">Current residential address.</p>
              </div>
              <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-2">
                <div className="md:col-span-2"><label className="font-bold text-gray-800">Full Address *</label><input name="address" value={formData.address} onChange={handleChange} required className={inputClass} placeholder="House / street / locality" /></div>
                <div><label className="font-bold text-gray-800">Village / Town *</label><input name="village" value={formData.village} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Post Office</label><input name="post_office" value={formData.post_office} onChange={handleChange} className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">District *</label><input name="district" value={formData.district} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">State *</label><input name="state" value={formData.state} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">PIN Code *</label><input name="pincode" type="text" inputMode="numeric" maxLength={6} value={formData.pincode} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="font-bold text-gray-800">Country</label><input name="country" value={formData.country} onChange={handleChange} className={inputClass} /></div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
              <div className="border-b border-gray-100 bg-green-50 px-6 py-6 sm:px-8">
                <p className="text-sm font-bold uppercase tracking-[3px] text-green-600">Section 04</p>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Course Selection</h2>
              </div>
              <div className="p-6 sm:p-8">
                <label className="font-bold text-gray-800">Select Course *</label>
                <select name="course" value={formData.course} onChange={handleChange} required className={inputClass}>
                  <option value="">Select a course</option>
                  <option value="Nazrah & Qirat">Nazrah & Qirat</option>
                  <option value="Hifz-ul-Quran">Hifz-ul-Quran</option>
                  <option value="Darse Nizami">Darse Nizami</option>
                  <option value="Islamic & Modern Education">Islamic & Modern Education</option>
                </select>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-100">
              <div className="border-b border-gray-100 bg-green-50 px-6 py-6 sm:px-8">
                <p className="text-sm font-bold uppercase tracking-[3px] text-green-600">Section 05</p>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Student Photo & Identity Proof</h2>
                <p className="mt-1 text-sm text-gray-500">Both are mandatory. Maximum 5 MB per file.</p>
              </div>
              <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-2">
                <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                  <label className="font-bold text-gray-800">Student Photo *</label>
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" required onChange={(e) => setStudentPhoto(e.target.files?.[0] || null)} className="mt-3 block w-full rounded-xl border border-gray-300 bg-white p-3 text-sm" />
                  {studentPhoto && <p className="mt-2 text-xs font-semibold text-green-700">✓ {studentPhoto.name}</p>}
                </div>
                <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                  <label className="font-bold text-gray-800">Identity Proof Type *</label>
                  <select value={identityProofType} onChange={(e) => setIdentityProofType(e.target.value)} required className={inputClass}>
                    <option value="">Select proof type</option>
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Birth Certificate">Birth Certificate</option>
                    <option value="Other Valid Identity Proof">Other Valid Identity Proof</option>
                  </select>
                  <label className="mt-5 block font-bold text-gray-800">Upload Identity Proof *</label>
                  <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" required onChange={(e) => setIdentityProof(e.target.files?.[0] || null)} className="mt-3 block w-full rounded-xl border border-gray-300 bg-white p-3 text-sm" />
                  {identityProof && <p className="mt-2 text-xs font-semibold text-green-700">✓ {identityProof.name}</p>}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-green-200 bg-green-50 p-6 shadow-xl sm:p-8">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={formData.whatsapp_opt_in} onChange={(e) => setFormData((current) => ({ ...current, whatsapp_opt_in: e.target.checked }))} className="mt-1 h-5 w-5" />
                <span className="text-sm leading-7 text-gray-700"><strong>WhatsApp Notifications:</strong> I agree to receive madrasa-related fee reminders, notices, exam updates and other important communication from Madrasa Majmaul Bahrain Bijol on WhatsApp.</span>
              </label>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={declarationAccepted} onChange={(e) => setDeclarationAccepted(e.target.checked)} className="mt-1 h-5 w-5" />
                <span className="text-sm leading-7 text-gray-700">I hereby declare that the information provided in this admission form is true and correct. I confirm that my parent/guardian has consented to this application.</span>
              </label>
              <button type="submit" disabled={loading} className="mt-7 w-full rounded-xl bg-green-700 px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "Submitting Application..." : "Submit Admission Application"}
              </button>
            </div>
          </form>

          <div className="mt-12 text-center"><Link href="/" className="font-bold text-green-700 hover:text-green-800">← Back to Website</Link></div>
        </div>
      </section>

      <Footer />
    </>
  );
}
