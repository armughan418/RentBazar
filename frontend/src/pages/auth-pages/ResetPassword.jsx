import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { resetPassword } from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import BrandedPageLayout from "../BrandedPageLayout";

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{7,}$/;

export default function ResetPassword() {
  const [resetToken] = useState(() => {
    try {
      return sessionStorage.getItem("rentbazarPasswordResetToken") || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!passwordRule.test(password)) {
      const message =
        "Use 7+ characters with uppercase, lowercase, a number, and a symbol.";
      notifyToast("error", message);
      return;
    }
    if (password !== confirmPassword) {
      const message = "Passwords do not match.";
      notifyToast("error", message);
      return;
    }

    if (!resetToken) {
      const message = "Verify your email reset code before choosing a new password.";
      notifyToast("error", message);
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPassword(resetToken, password);
      sessionStorage.removeItem("rentbazarPasswordResetToken");
      setIsComplete(true);
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BrandedPageLayout
      eyebrow="Account access"
      title="A fresh start, just a step away."
      description="Choose a new password to keep your RentBazar account secure."
    >
      <section className="mx-auto w-full max-w-md rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white p-6 shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:p-9">
        <Link
          to="/"
          aria-label="Back to login"
          className="mb-7 flex h-10 w-10 items-center justify-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF]"
        >
          <ArrowLeft size={17} />
        </Link>
        <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[#0A1F5C] sm:text-3xl">
          {isComplete ? "Password updated" : "Choose a new password"}
        </h1>
        {!resetToken && !isComplete ? (
          <div className="mt-3 text-sm leading-6 text-[#64748B]">
            <p>Verify the reset code sent to your email before changing your password.</p>
            <Link className="mt-3 inline-block font-bold text-[#0B3D91] hover:underline" to="/forgot-password">
              Request a reset code
            </Link>
          </div>
        ) : isComplete ? (
          <p className="mt-3 text-sm leading-6 text-[#64748B]">
            Your password has been changed.{" "}
            <Link className="font-bold text-[#0B3D91] hover:underline" to="/">
              Log in
            </Link>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <PasswordInput
              id="new-password"
              label="New password"
              value={password}
              onChange={setPassword}
            />
            <PasswordInput
              id="confirm-password"
              label="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-[52px] w-full rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </section>
    </BrandedPageLayout>
  );
}

function PasswordInput({ id, label, value, onChange }) {
  return (
    <label htmlFor={id} className="block text-[13px] font-semibold text-[#0A1F5C]">
      {label}
      <span className="mt-2 flex h-[50px] items-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] transition focus-within:border-[#0B3D91] focus-within:ring-2 focus-within:ring-[#0B3D91]/20">
        <LockKeyhole className="ml-4 h-4 w-4 shrink-0 text-[#0B3D91]" />
        <input
          id={id}
          type="password"
          autoComplete="new-password"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent px-3 py-3 text-sm text-[#111827] outline-none"
        />
      </span>
    </label>
  );
}
