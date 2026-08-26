import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { registrationFormSchema } from "../auth/schemas.js";
import { useAuth } from "../auth/useAuth.js";
import { AuthCard } from "../components/auth/AuthCard.jsx";
import { FormField } from "../components/auth/FormField.jsx";
import { applyApiFormError } from "../lib/formErrors.js";

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registrationFormSchema) });

  async function submit({ email, password }) {
    try {
      await registerAccount({ email, password });
      navigate("/dashboard", { replace: true });
    } catch (error) {
      applyApiFormError(
        error,
        setError,
        "Unable to create your account. Check your connection and try again.",
      );
    }
  }

  return (
    <AuthCard
      eyebrow="Start with trust"
      title="Create your private career workspace."
      description="Begin with a secure account. Evidence connections, profile data, document review, and scoring arrive in later verified milestones."
      alternate={{ text: "Already registered?", label: "Sign in", to: "/login" }}
    >
      <h2 className="text-2xl font-extrabold text-ink">Create account</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Registration creates a student account and signs you in immediately.</p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        <FormField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          error={errors.email}
          registration={register("email")}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          error={errors.password}
          registration={register("password")}
          hint="Use at least 10 characters, including a letter and number."
        />
        <FormField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          registration={register("confirmPassword")}
        />

        {errors.root ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {errors.root.message}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Creating account..." : "Create secure account"}
        </button>
      </form>
    </AuthCard>
  );
}
