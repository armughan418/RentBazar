import { useEffect, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { sendEmailOtp, verifyEmailOtp } from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import VerificationShell from "./VerificationShell";

const RESEND_DELAY_MS = 2 * 60 * 1000;

export default function EmailVerification() {
  const navigate = useNavigate();
  const [otp, setOtp] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const registration = JSON.parse(
    sessionStorage.getItem("rentbazarRegistration") || "{}",
  );
  const email = registration.email || "your email address";
  const storageKey = `rentbazarEmailOtp:${email.toLowerCase()}`;
  const [otpState, setOtpState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "null");
    } catch {
      return null;
    }
  });
  const [now, setNow] = useState(0);
  const sent = Boolean(otpState?.sentAt);
  const countdownReady = now > 0;
  const remainingSeconds = countdownReady
    ? Math.max(0, Math.ceil(((otpState?.resendAt || 0) - now) / 1000))
    : 0;

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const saveOtpState = (sentAt, resendAt) => {
    const nextState = { sentAt, resendAt };
    localStorage.setItem(storageKey, JSON.stringify(nextState));
    setOtpState(nextState);
  };

  const requestOtp = async () => {
    setIsSending(true);
    try {
      await sendEmailOtp();
      const sentAt = Date.now();
      saveOtpState(sentAt, sentAt + RESEND_DELAY_MS);
    } catch (requestError) {
      if (requestError.retryAfterSeconds) {
        const sentAt = Date.now();
        saveOtpState(
          otpState?.sentAt || sentAt,
          sentAt + requestError.retryAfterSeconds * 1000,
        );
      }
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsSending(false);
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      const message = "Enter the 6-digit OTP sent to your email.";
      notifyToast("error", message);
      return;
    }

    setIsVerifying(true);
    try {
      await verifyEmailOtp(otp);
      localStorage.removeItem(storageKey);
      sessionStorage.setItem("rentbazarEmailVerified", "true");
      navigate("/verification/schedule");
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <VerificationShell
      step={3}
      eyebrow="Step 3 of 5"
      title="Verify your email"
      description={
        sent
          ? `A one-time code was sent to ${email}.`
          : `We will send a one-time code to ${email}.`
      }
      brandEyebrow="Email verification"
      brandTitle="Your inbox is the next step."
      brandDescription="Confirm your email address to keep your RentBazar account secure and continue setup."
    >
      <div className="mb-5 flex items-center gap-4 border-b border-[#e1e9ef] pb-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
          <Mail size={21} />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B3D91]">
            {sent ? "Code sent to" : "Email to verify"}
          </p>
          <p className="mt-1 break-all text-sm font-bold text-[#0A1F5C]">
            {email}
          </p>
        </div>
      </div>
      <p className="mb-5 text-xs leading-5 text-[#64748B]">
        The code expires in 2 minutes. Check your inbox, including Spam or Junk,
        and do not share it with anyone.
      </p>
      {!sent ? (
        <button
          type="button"
          onClick={requestOtp}
          disabled={isSending}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSending ? "Sending..." : "Send email OTP"} <ArrowRight size={17} />
        </button>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <label           className="block text-[13px] font-semibold text-[#0A1F5C]">
            6-digit OTP
            <input
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
              }}
              inputMode="numeric"
              placeholder="000000"
              className="mt-2 w-full rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-4 py-3 text-center text-lg tracking-[0.35em] text-[#111827] outline-none transition focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20"
            />
          </label>
          <button
            disabled={isVerifying}
            className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[#0B3D91]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isVerifying ? "Verifying..." : "Verify email"}{" "}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            onClick={requestOtp}
            disabled={isSending || !countdownReady || remainingSeconds > 0}
            className="w-full text-xs font-semibold text-[#0B3D91] disabled:opacity-60"
          >
            {isSending
              ? "Sending..."
              : !countdownReady
                ? "Checking resend timer..."
                : remainingSeconds > 0
                  ? `Resend OTP in ${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`
                  : "Resend OTP"}
          </button>
        </form>
      )}
    </VerificationShell>
  );
}
