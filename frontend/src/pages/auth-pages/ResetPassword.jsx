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
      <section className="mx-auto w-full max-w-md rounded-2xl bg-white p-7 shadow-[0_18px_50px_rgba(36,103,137,0.12)] sm:p-9">
        <Link
          to="/"
          aria-label="Back to login"
          className="mb-8 flex h-10 w-10 items-center justify-center rounded-full border border-[#d8e3ed] text-[#52718a] hover:border-[#08a875] hover:text-[#08a875]"
        >
          <ArrowLeft size={17} />
        </Link>
        <h1 className="text-3xl font-extrabold">
          {isComplete ? "Password updated" : "Choose a new password"}
        </h1>
        {!resetToken && !isComplete ? (
          <div className="mt-3 text-sm text-[#71869a]">
            <p>Verify the reset code sent to your email before changing your password.</p>
            <Link className="mt-3 inline-block font-bold text-[#08a875]" to="/forgot-password">
              Request a reset code
            </Link>
          </div>
        ) : isComplete ? (
          <p className="mt-3 text-sm text-[#71869a]">
            Your password has been changed.{" "}
            <Link className="font-bold text-[#08a875]" to="/">
              Log in
            </Link>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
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
              className="h-12 w-full rounded-lg bg-linear-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white disabled:opacity-60"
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
    <label htmlFor={id} className="block text-xs font-bold">
      {label}
      <span className="mt-2 flex items-center rounded-lg border border-[#d8e3ed] focus-within:border-[#1ca88f]">
        <LockKeyhole className="ml-3 h-4 w-4 shrink-0 text-[#7c91a4]" />
        <input
          id={id}
          type="password"
          autoComplete="new-password"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent px-3 py-3 text-sm outline-none"
        />
      </span>
    </label>
  );
}
