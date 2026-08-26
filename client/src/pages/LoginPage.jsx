import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { loginFormSchema } from "../auth/schemas.js";
import { AuthCard } from "../components/auth/AuthCard.jsx";
import { FormField } from "../components/auth/FormField.jsx";
import { applyApiFormError } from "../lib/formErrors.js";

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginFormSchema) });

  const destination = location.state?.from?.pathname || "/dashboard";

  async function submit(credentials) {
    try {
      await login(credentials);
      navigate(destination, { replace: true });
    } catch (error) {
      applyApiFormError(
        error,
        setError,
        "Unable to sign in. Check your connection and try again.",
      );
    }
  }

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to continue your evidence journey."
      description="Your protected workspace will eventually hold connected profiles, reviewed documents, job analyses, and readiness history."
      alternate={{ text: "New to CareerCompass?", label: "Create an account", to: "/register" }}
    >
      <h2 className="text-2xl font-extrabold text-ink">Sign in</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Use the email and password registered with this account.</p>

      {location.state?.message ? (
        <div role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-brand-dark">
          {location.state.message}
        </div>
      ) : null}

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
          autoComplete="current-password"
          error={errors.password}
          registration={register("password")}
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
          {isSubmitting ? "Signing in..." : "Sign in securely"}
        </button>
      </form>
    </AuthCard>
  );
}
