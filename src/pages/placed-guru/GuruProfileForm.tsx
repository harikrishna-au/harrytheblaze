import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, X, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PhotoUploader from "./PhotoUploader";
import AvailabilityScheduler, {
  WeeklyAvailability,
  availabilityProblem,
} from "./AvailabilityScheduler";
import { Expert } from "../connect/ExpertCard";
import { useAuth } from "@clerk/clerk-react";

const MAIN_COMPANIES = ["Accenture", "Infosys", "TCS", "Cognizant"] as const;
const MAIN_COMPANIES_LIST = [...MAIN_COMPANIES] as string[];

interface GuruProfileFormProps {
  userId: string;
  expertId?: string;
  initialData?: Expert | null;
  onSuccess?: (id: string) => void;
  onCancel?: () => void;
}

const GuruProfileForm = ({
  userId,
  expertId,
  initialData,
  onSuccess,
  onCancel,
}: GuruProfileFormProps) => {
  const { getToken } = useAuth();
  const isEdit = Boolean(expertId);

  /* ── Core info ──────────────────────────────────────────────────── */
  const [name, setName] = useState(initialData?.name ?? "");
  const [email, setEmail] = useState((initialData as any)?.email ?? "");
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [bio, setBio] = useState(initialData?.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(initialData?.photo_url ?? "");
  // Held as text so the field can be emptied while typing; the minimum is enforced on blur and save.
  const [priceText, setPriceText] = useState(String(initialData?.price_inr ?? 100));
  const price = Math.max(1, parseInt(priceText, 10) || 1);
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>(initialData?.skills ?? []);

  /* ── Placement info ─────────────────────────────────────────────── */
  const [company, setCompany] = useState(() => {
    if (!initialData?.company) return "";
    return MAIN_COMPANIES_LIST.includes(initialData.company) ? initialData.company : "Other";
  });
  const [customCompany, setCustomCompany] = useState(() => {
    if (!initialData?.company) return "";
    return MAIN_COMPANIES_LIST.includes(initialData.company) ? "" : initialData.company;
  });
  const [interviewDate, setInterviewDate] = useState(initialData?.interview_date ?? "");
  const [packageLpa, setPackageLpa] = useState(
    initialData?.package_lpa != null ? String(initialData.package_lpa) : "",
  );
  const [proofUrl, setProofUrl] = useState(initialData?.proof_url ?? "");

  /* ── Availability ───────────────────────────────────────────────── */
  const [availability, setAvailability] = useState<WeeklyAvailability>({});
  const [fetchingAvailability, setFetchingAvailability] = useState(false);

  // In edit mode: load existing availability from DB
  useEffect(() => {
    if (!expertId) return;
    setFetchingAvailability(true);
    supabase
      .from("availability")
      .select("*")
      .eq("expert_id", expertId)
      .then(({ data }) => {
        if (data && data.length > 0) {
          const avail: WeeklyAvailability = {};
          data.forEach((row: any) => {
            if (!avail[row.day_of_week]) avail[row.day_of_week] = [];
            avail[row.day_of_week].push({
              start: String(row.start_time).slice(0, 5),
              end: String(row.end_time).slice(0, 5),
            });
          });
          setAvailability(avail);
        }
        setFetchingAvailability(false);
      });
  }, [expertId]);

  /* ── UI state ───────────────────────────────────────────────────── */
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  /* ── Helpers ────────────────────────────────────────────────────── */
  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) {
      setSkills((prev) => [...prev, s]);
      setSkillInput("");
    }
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setTitle("");
    setBio("");
    setPhotoUrl("");
    setPriceText("100");
    setSkills([]);
    setSkillInput("");
    setCompany("");
    setCustomCompany("");
    setInterviewDate("");
    setPackageLpa("");
    setProofUrl("");
    setAvailability({});
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Expert name is required");
      return;
    }
    if (!company) {
      toast.error("Please select the company they got placed into");
      return;
    }

    const timeProblem = availabilityProblem(availability);
    if (timeProblem) {
      toast.error(timeProblem);
      return;
    }

    const resolvedCompany = company === "Other" ? customCompany.trim() : company;
    if (company === "Other" && !customCompany.trim()) {
      toast.error("Please enter the company name");
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim() || null,
      title: title.trim() || null,
      bio: bio.trim() || null,
      photo_url: photoUrl || null,
      skills: skills.length > 0 ? skills : null,
      price_inr: price,
      company: resolvedCompany,
      interview_date: interviewDate || null,
      package_lpa: packageLpa ? parseFloat(packageLpa) : null,
      proof_url: proofUrl || null,
      user_id: userId,
    };

    const availabilityRows = Object.entries(availability).flatMap(([dayStr, windows]) =>
      windows.map((w) => ({
        day_of_week: Number(dayStr),
        start_time: `${w.start}:00`,
        end_time: `${w.end}:00`,
      })),
    );

    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please sign in again");
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/connect-expert-profile`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "save",
            expert_id: isEdit ? expertId : undefined,
            profile: payload,
            availability: availabilityRows,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to save profile");

      toast.success(isEdit ? "Profile updated!" : "Profile submitted for admin approval!");
      if (onSuccess) {
        onSuccess(result.expert_id);
      } else {
        setSuccess(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Styles ─────────────────────────────────────────────────────── */
  const inputCls =
    "w-full px-3.5 py-2.5 bg-[var(--color-paper-3)] border-[1.5px] border-[var(--color-ink)] text-[var(--color-ink)] text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] transition-all font-['Inter']";
  const labelCls = "block text-sm font-medium text-[var(--color-ink)] mb-1.5 font-['Inter']";
  const sectionLabel =
    "text-xs font-semibold text-[var(--color-muted)] uppercase tracking-widest mb-4 font-['Inter']";

  /* ── Success screen (only when used standalone, no onSuccess prop) ── */
  if (success) {
    return (
      <div className="flex flex-col items-center text-center py-10 space-y-5">
        <div className="relative">
          <div className="relative w-16 h-16 bg-[var(--color-paper-2)] border border-[var(--color-rule)] rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-[var(--color-ink)]" />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-display uppercase text-[var(--color-ink)] mb-1">
            Profile Submitted!
          </h2>
          <p className="text-[var(--color-muted)] text-sm font-['Inter']">
            An admin will review it before it appears on Connect.
          </p>
        </div>
        <button
          onClick={resetForm}
          className="px-6 py-2.5 bg-[var(--color-accent)] text-[var(--color-ink)] active:scale-[0.97] rounded-full text-sm font-medium font-['Inter'] transition-all"
        >
          Add Another Expert
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* ── Basic Info ─────────────────────────────────────────────── */}
      <div>
        <p className={sectionLabel}>Basic Info</p>
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <PhotoUploader value={photoUrl} onChange={setPhotoUrl} label="Profile Photo" />
          <div className="flex-1 w-full space-y-3">
            <div>
              <label className={labelCls}>
                Full Name <span className="text-[var(--color-muted)]">*</span>
              </label>
              <input
                type="text"
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Your Email{" "}
                <span className="text-[var(--color-muted)] font-normal text-xs">
                  (for session notifications)
                </span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Title / Qualifications</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SDE at Accenture · IIT Delhi '24"
                className={inputCls}
              />
            </div>
          </div>
        </div>
        <div className="mt-4">
          <label className={labelCls}>Short Bio</label>
          <textarea
            value={bio}
            rows={3}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell students about yourself, your interview journey, and how you can help..."
            className={`${inputCls} resize-none`}
          />
        </div>
      </div>

      {/* ── Placement Details ──────────────────────────────────────── */}
      <div>
        <p className={sectionLabel}>Placement Details</p>
        <div className="space-y-5">
          {/* Company selector */}
          <div>
            <label className={labelCls}>
              Company Placed Into <span className="text-[var(--color-muted)]">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {([...MAIN_COMPANIES, "Other"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCompany(c);
                    if (c !== "Other") setCustomCompany("");
                  }}
                  className={`py-2.5 px-3 rounded-full text-sm font-medium border transition-all font-['Inter'] ${
                    company === c
                      ? "bg-[var(--color-accent)] text-[var(--color-ink)]       active:scale-[0.97] border-[var(--color-ink)]"
                      : "bg-[var(--color-paper-2)] text-[var(--color-ink)] border-[var(--color-rule)] hover:border-[var(--color-ink)] hover:bg-[var(--color-paper-2)]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            {company === "Other" && (
              <input
                type="text"
                value={customCompany}
                onChange={(e) => setCustomCompany(e.target.value)}
                placeholder="Enter company name"
                className={`${inputCls} mt-2`}
              />
            )}
          </div>

          {/* Interview date + Package */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Interview / Drive Date</label>
              <input
                type="date"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                max={new Date().toISOString().split("T")[0]}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Package Offered</label>
              <div className="relative">
                <input
                  type="number"
                  value={packageLpa}
                  onChange={(e) => setPackageLpa(e.target.value)}
                  placeholder="e.g. 8.5"
                  min={0}
                  step={0.1}
                  className={`${inputCls} pr-12`}
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)] text-xs font-['Inter']">
                  LPA
                </span>
              </div>
            </div>
          </div>

          {/* Proof upload */}
          <PhotoUploader
            value={proofUrl}
            onChange={setProofUrl}
            bucket="expert-proofs"
            accept="image/*,application/pdf"
            label="Proof of Selection"
            hint="Offer letter screenshot, selection email screenshot, etc. (image or PDF · max 10MB)"
          />
        </div>
      </div>

      {/* ── Skills ─────────────────────────────────────────────────── */}
      <div>
        <p className={sectionLabel}>Skills & Tags</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {skills.map((skill, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--color-paper-2)] text-[var(--color-ink)] rounded-full text-xs font-medium font-['Inter']"
            >
              {skill}
              <button
                type="button"
                onClick={() => setSkills((p) => p.filter((_, j) => j !== i))}
                className="text-[var(--color-muted)] hover:text-[var(--color-error)] transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Type a skill and press Enter (e.g. DSA, HR Interview, Accenture)"
            className={`${inputCls} flex-1`}
          />
          <button
            type="button"
            onClick={addSkill}
            className="px-3 py-2.5 bg-[var(--color-paper-2)] text-[var(--color-ink)] rounded-2xl hover:bg-[var(--color-paper-2)] transition-colors flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Session Settings ───────────────────────────────────────── */}
      <div>
        <p className={sectionLabel}>Session Settings</p>
        <div className="flex items-center gap-2">
          <span className="text-[var(--color-muted)] text-sm font-['Inter']">₹</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={priceText}
            aria-label="Price in rupees per 20-minute session"
            onChange={(e) => setPriceText(e.target.value.replace(/\D/g, "").slice(0, 6))}
            onBlur={() => setPriceText(String(price))}
            className="w-28 px-3.5 py-2.5 bg-[var(--color-paper-3)] border-[1.5px] border-[var(--color-ink)] text-[var(--color-ink)] text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] transition-all font-['Inter']"
          />
          <span className="text-[var(--color-muted)] text-xs font-['Inter']">
            per 20-min session
          </span>
        </div>
      </div>

      {/* ── Availability ───────────────────────────────────────────── */}
      <div>
        <p className={sectionLabel}>Availability</p>
        {fetchingAvailability ? (
          <div className="flex items-center gap-2 py-4 text-[var(--color-muted)] text-sm font-['Inter']">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading availability...
          </div>
        ) : (
          <AvailabilityScheduler value={availability} onChange={setAvailability} />
        )}
      </div>

      <p className="mb-4 text-xs leading-relaxed text-[var(--color-muted)] font-['Inter']">
        By submitting, you confirm that the details above are true and that on your calls you will
        share your own experience and advice only. Do not share confidential test content or
        anything covered by a confidentiality agreement you signed. See the{" "}
        <a href="/terms" className="underline">
          Terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="underline">
          Privacy Policy
        </a>
        .
      </p>

      {/* ── Actions ────────────────────────────────────────────────── */}
      <div className={onCancel ? "flex gap-3" : ""}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3.5 bg-[var(--color-paper-2)] text-[var(--color-ink)] rounded-2xl text-sm font-medium font-['Inter'] hover:bg-[var(--color-paper-2)] transition-all duration-200"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading || fetchingAvailability}
          className={`${onCancel ? "flex-1" : "w-full"} py-3.5 bg-[var(--color-accent)] text-[var(--color-ink)] active:scale-[0.97] rounded-full text-sm font-medium font-['Inter'] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />{" "}
              {isEdit ? "Saving..." : "Creating Profile..."}
            </>
          ) : isEdit ? (
            "Save Changes"
          ) : (
            "Create Expert Profile"
          )}
        </button>
      </div>
    </form>
  );
};

export default GuruProfileForm;
