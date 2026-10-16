import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  requestPasswordReset,
  verifyPasswordResetOtp,
} from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import BrandedPageLayout from "../BrandedPageLayout";

const RESEND_DELAY_SECONDS = 120;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (secondsRemaining <= 0) return undefined;
    const timeout = window.setTimeout(
      () => setSecondsRemaining((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [secondsRemaining]);

  const sendCode = async () => {
    setIsSubmitting(true);

    try {
      const result = await requestPasswordReset(email);
      setCodeSent(true);
      setSecondsRemaining(
        result.retryAfterSeconds || RESEND_DELAY_SECONDS,
      );
    } catch (requestError) {
      if (requestError.retryAfterSeconds) {
        setSecondsRemaining(requestError.retryAfterSeconds);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendCode = async (event) => {
    event.preventDefault();
    await sendCode();
  };

  const handleVerifyCode = async (event) => {
    event.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      notifyToast("error", "Enter the 6-digit code sent to your email.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await verifyPasswordResetOtp(email, otp);
      sessionStorage.setItem("rentbazarPasswordResetToken", result.resetToken);
      navigate("/reset-password");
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
      description="Get back to your RentBazar account and continue finding what you need."
    >
      <section className="mx-auto w-full max-w-md rounded-2xl bg-white p-7 shadow-[0_18px_50px_rgba(36,103,137,0.12)] sm:p-9">
        <Link
          to="/"
          aria-label="Back to login"
          className="mb-8 flex h-10 w-10 items-center justify-center rounded-full border border-[#d8e3ed] text-[#52718a] hover:border-[#08a875] hover:text-[#08a875]"
        >
          <ArrowLeft size={17} />
        </Link>
        <h1 className="text-3xl font-extrabold">Reset your password</h1>
        <p className="mt-2 text-sm text-[#71869a]">
          {codeSent
            ? "Enter the 6-digit code sent to your email. The code is valid for 2 minutes."
            : "Enter the email address associated with your account. We will email you a 2-minute reset code."}
        </p>

        <form
          onSubmit={codeSent ? handleVerifyCode : handleSendCode}
          className="mt-7 space-y-4"
        >
          <label htmlFor="reset-email" className="block text-xs font-bold">
            Email address
          </label>
          <div className="flex items-center rounded-lg border border-[#d8e3ed] focus-within:border-[#1ca88f]">
            <Mail className="ml-3 h-4 w-4 shrink-0 text-[#7c91a4]" />
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full bg-transparent px-3 py-3 text-sm outline-none"
              readOnly={codeSent}
            />
          </div>
          {codeSent && (
            <label htmlFor="reset-otp" className="block text-xs font-bold">
              6-digit email code
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                className="mt-2 w-full rounded-lg border border-[#d8e3ed] px-4 py-3 text-center text-lg tracking-[0.35em] outline-none transition focus:border-[#1ca88f]"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white disabled:opacity-60"
          >
            {isSubmitting
              ? codeSent
                ? "Verifying..."
                : "Sending..."
              : codeSent
                ? "Verify code"
                : "Send reset code"}
            <ArrowRight size={17} />
          </button>
          {codeSent && (
            <button
              type="button"
              onClick={sendCode}
              disabled={isSubmitting || secondsRemaining > 0}
              className="w-full py-2 text-xs font-bold text-[#08a875] disabled:cursor-not-allowed disabled:text-[#9aabb8]"
            >
              {secondsRemaining > 0
                ? `Resend code in ${String(Math.floor(secondsRemaining / 60)).padStart(2, "0")}:${String(secondsRemaining % 60).padStart(2, "0")}`
                : "Resend reset code"}
            </button>
          )}
        </form>
      </section>
    </BrandedPageLayout>
  );
}
