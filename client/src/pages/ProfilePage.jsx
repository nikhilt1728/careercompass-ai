import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "../components/auth/FormField.jsx";
import { applyApiFormError } from "../lib/formErrors.js";
import { getProfile, updateProfile } from "../lib/profileApi.js";
import { profileFormSchema } from "./profileSchema.js";

const emptyValues = {
  fullName: "",
  headline: "",
  bio: "",
  location: "",
  phone: "",
  github: "",
  linkedin: "",
  website: "",
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startYear: null,
  endYear: null,
  current: false,
  targetRole: "",
  workModes: [],
  weeklyLearningHours: 5,
  showEmail: false,
  showPhone: false,
  showLocation: false,
};

function formValues(profile) {
  const education = profile.education?.[0] ?? {};
  return {
    ...emptyValues,
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    location: profile.location ?? "",
    phone: profile.phone ?? "",
    github: profile.links?.github ?? "",
    linkedin: profile.links?.linkedin ?? "",
    website: profile.links?.website ?? "",
    institution: education.institution ?? "",
    degree: education.degree ?? "",
    fieldOfStudy: education.fieldOfStudy ?? "",
    startYear: education.startYear,
    endYear: education.endYear,
    current: education.current ?? false,
    targetRole: profile.preferences?.targetRoles?.[0] ?? "",
    workModes: profile.preferences?.workModes ?? [],
    weeklyLearningHours: profile.preferences?.weeklyLearningHours ?? 5,
    showEmail: profile.visibility?.email ?? false,
    showPhone: profile.visibility?.phone ?? false,
    showLocation: profile.visibility?.location ?? false,
  };
}

export function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loadState, setLoadState] = useState("loading");
  const [notice, setNotice] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileFormSchema), defaultValues: emptyValues });

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const loaded = await getProfile();
      setProfile(loaded);
      reset(formValues(loaded));
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, [reset]);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function submit(values) {
    setNotice(null);
    const hasEducation = values.institution || values.degree;
    const payload = {
      fullName: values.fullName,
      headline: values.headline,
      bio: values.bio,
      location: values.location,
      phone: values.phone,
      links: {
        github: values.github,
        linkedin: values.linkedin,
        website: values.website,
      },
      education: hasEducation
        ? [
            {
              institution: values.institution,
              degree: values.degree,
              fieldOfStudy: values.fieldOfStudy,
              startYear: values.startYear,
              endYear: values.endYear,
              current: values.current,
            },
          ]
        : [],
      preferences: {
        targetRoles: values.targetRole ? [values.targetRole] : [],
        workModes: values.workModes,
        weeklyLearningHours: values.weeklyLearningHours,
      },
      visibility: {
        email: values.showEmail,
        phone: values.showPhone,
        location: values.showLocation,
      },
    };

    try {
      const saved = await updateProfile(payload);
      setProfile(saved);
      setNotice("Profile saved and completion recalculated.");
    } catch (error) {
      applyApiFormError(error, setError, "Unable to save your profile.");
    }
  }

  if (loadState === "loading") {
    return <main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-muted">Loading your profile...</main>;
  }

  if (loadState === "error") {
    return (
      <main className="grid min-h-[65vh] place-items-center px-5 text-center">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Profile unavailable</h1>
          <p className="mt-2 text-muted">Your data was not changed.</p>
          <button type="button" onClick={load} className="mt-5 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white">Try again</button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Profile and preferences</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Build the evidence foundation.</h1>
          <p className="mt-3 max-w-2xl leading-7 text-muted">Everything stays private unless you explicitly enable a visibility setting.</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Completion</p>
          <p className="mt-1 text-3xl font-black text-ink">{profile.completion.percentage}%</p>
        </div>
      </div>

      <form className="mt-9 space-y-7" onSubmit={handleSubmit(submit)} noValidate>
        <section className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <h2 className="sm:col-span-2 text-xl font-extrabold text-ink">Basics</h2>
          <FormField label="Full name" name="fullName" autoComplete="name" error={errors.fullName} registration={register("fullName")} />
          <FormField label="Professional headline" name="headline" error={errors.headline} registration={register("headline")} />
          <FormField label="Location" name="location" autoComplete="address-level2" error={errors.location} registration={register("location")} />
          <FormField label="Phone" name="phone" autoComplete="tel" error={errors.phone} registration={register("phone")} />
          <label className="sm:col-span-2 block" htmlFor="bio"><span className="text-sm font-bold text-ink">Bio</span><textarea id="bio" rows="4" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-brand focus:ring-4 focus:ring-blue-100" {...register("bio")} /></label>
        </section>

        <section className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <h2 className="sm:col-span-2 text-xl font-extrabold text-ink">Education and links</h2>
          <FormField label="Institution" name="institution" error={errors.institution} registration={register("institution")} />
          <FormField label="Degree" name="degree" error={errors.degree} registration={register("degree")} />
          <FormField label="Field of study" name="fieldOfStudy" error={errors.fieldOfStudy} registration={register("fieldOfStudy")} />
          <div className="grid grid-cols-2 gap-3"><FormField label="Start year" name="startYear" type="number" error={errors.startYear} registration={register("startYear", { valueAsNumber: true })} /><FormField label="End year" name="endYear" type="number" error={errors.endYear} registration={register("endYear", { valueAsNumber: true })} /></div>
          <FormField label="GitHub URL" name="github" type="url" error={errors.github} registration={register("github")} />
          <FormField label="LinkedIn URL" name="linkedin" type="url" error={errors.linkedin} registration={register("linkedin")} />
          <FormField label="Website URL" name="website" type="url" error={errors.website} registration={register("website")} />
        </section>

        <section className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <h2 className="sm:col-span-2 text-xl font-extrabold text-ink">Goals and privacy</h2>
          <FormField label="Primary target role" name="targetRole" error={errors.targetRole} registration={register("targetRole")} />
          <FormField label="Weekly learning hours" name="weeklyLearningHours" type="number" error={errors.weeklyLearningHours} registration={register("weeklyLearningHours", { valueAsNumber: true })} />
          <fieldset><legend className="text-sm font-bold text-ink">Work modes</legend><div className="mt-3 flex flex-wrap gap-4">{["remote", "hybrid", "onsite"].map((mode) => <label key={mode} className="flex items-center gap-2 text-sm capitalize"><input type="checkbox" value={mode} {...register("workModes")} />{mode}</label>)}</div></fieldset>
          <fieldset><legend className="text-sm font-bold text-ink">Public contact fields</legend><div className="mt-3 space-y-2">{[["showEmail", "Email"], ["showPhone", "Phone"], ["showLocation", "Location"]].map(([name, label]) => <label key={name} className="flex items-center gap-2 text-sm"><input type="checkbox" {...register(name)} />Show {label.toLowerCase()}</label>)}</div></fieldset>
        </section>

        {errors.root ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{errors.root.message}</div> : null}
        {notice ? <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}
        <button type="submit" disabled={isSubmitting} className="rounded-xl bg-ink px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">{isSubmitting ? "Saving..." : "Save profile"}</button>
      </form>
    </main>
  );
}
