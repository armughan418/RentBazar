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
      <section className="mx-auto w-full max-w-md rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white p-6 shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:p-9">
        <Link
          to="/"
          aria-label="Back to login"
        className="mb-7 flex h-10 w-10 items-center justify-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF]"
        >
          <ArrowLeft size={17} />
        </Link>
        <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[#0A1F5C] sm:text-3xl">Reset your password</h1>
        <p className="mt-2 text-sm leading-6 text-[#64748B]">
          {codeSent
            ? "Enter the 6-digit code sent to your email. The code is valid for 2 minutes."
            : "Enter the email address associated with your account. We will email you a 2-minute reset code."}
        </p>

        <form
          onSubmit={codeSent ? handleVerifyCode : handleSendCode}
          className="mt-7 space-y-5"
        >
          <label htmlFor="reset-email" className="block text-[13px] font-semibold text-[#0A1F5C]">
            Email address
          </label>
          <div className="flex h-[50px] items-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] transition focus-within:border-[#0B3D91] focus-within:ring-2 focus-within:ring-[#0B3D91]/20">
            <Mail className="ml-4 h-4 w-4 shrink-0 text-[#0B3D91]" />
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full bg-transparent px-3 py-3 text-sm text-[#111827] outline-none placeholder:text-[#8A94A6]"
              readOnly={codeSent}
            />
          </div>
          {codeSent && (
            <label htmlFor="reset-otp" className="block text-[13px] font-semibold text-[#0A1F5C]">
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
                className="mt-2 w-full rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-4 py-3 text-center text-lg tracking-[0.35em] text-[#111827] outline-none transition focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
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
              className="w-full py-2 text-xs font-bold text-[#0B3D91] disabled:cursor-not-allowed disabled:text-[#9aabb8]"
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
