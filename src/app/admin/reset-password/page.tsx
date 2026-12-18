
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 7 9 7a15.7 15.7 0 01-3 3.7" />
      <path d="M6.2 6.2C3.5 8 2 12 2 12s4 7 10 7a9.8 9.8 0 004-.8" />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyRecoverySession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      const recoverySession = data.session;

      if (error || !recoverySession?.user) {
        setMessage(
          "Your password reset link is invalid or expired. Please request a new one."
        );
        setValidSession(false);
      } else {
        setValidSession(true);
      }

      setVerifying(false);
    }

    verifyRecoverySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "PASSWORD_RECOVERY" && session?.user) {
        setValidSession(true);
        setMessage("");
        setVerifying(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setResetSuccess(true);
      setMessage("Password updated successfully!");

      await supabase.auth.signOut();

      setTimeout(() => {
        router.replace("/admin/login");
      }, 1500);
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="rounded-xl border border-slate-200 bg-white px-8 py-6 text-center shadow-sm">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-[3px] border-green-100 border-t-[#14532d]" />
          <p className="text-sm font-medium text-slate-600">
            Verifying reset link...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <form
        onSubmit={handleReset}
        className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Reset Admin Password
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create a new secure password for your account.
          </p>
        </div>

        {validSession ? (
          <>
            {/* New Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                New Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-3 pr-12 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                  placeholder="Enter new password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center justify-center px-4 text-slate-400 transition hover:text-teal-700 focus:outline-none"
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirm Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-3 pr-12 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                  placeholder="Confirm new password"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((prev) => !prev)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute inset-y-0 right-0 flex items-center justify-center px-4 text-slate-400 transition hover:text-teal-700 focus:outline-none"
                >
                  <EyeIcon visible={showConfirmPassword} />
                </button>
              </div>
            </div>

            {/* Message */}
            {message && (
              <p
                role={resetSuccess ? "status" : "alert"}
                className={`rounded-lg border p-3 text-sm ${
                  resetSuccess
                    ? "border-green-100 bg-green-50 text-green-700"
                    : "border-red-100 bg-red-50 text-red-600"
                }`}
              >
                {message}
              </p>
            )}

            {/* Submit */}
            {!resetSuccess && (
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#172B35] p-3 font-semibold text-white transition hover:bg-[#263F4B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            )}
          </>
        ) : (
          <>
            <p
              role="alert"
              className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600"
            >
              {message}
            </p>

            <button
              type="button"
              onClick={() => router.replace("/admin/login")}
              className="w-full rounded-lg bg-[#172B35] p-3 font-semibold text-white transition hover:bg-[#263F4B]"
            >
              Back to Login
            </button>
          </>
        )}
      </form>
    </div>
  );
}
