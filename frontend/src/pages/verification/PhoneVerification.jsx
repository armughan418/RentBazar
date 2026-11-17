import { useEffect, useState } from "react";
import {
  ArrowRight,
  Pencil,
  Phone,
  RotateCw,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  resendRegistrationPhoneOtp,
  verifyRegistrationPhone,
} from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import VerificationShell from "./VerificationShell";

const readPhoneRegistration = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem("rentbazarPhoneRegistration") || "{}",
    );
  } catch {
    return {};
  }
};

export default function PhoneVerification() {
  const navigate = useNavigate();
  const [otp, setOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const pending = readPhoneRegistration();
  const hasChallenge = Boolean(pending.challengeToken);
  const phone = pending.phoneNo || "your phone number";
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  useEffect(() => {
    const updateCountdown = () =>
      setSecondsRemaining(
        Math.max(0, Math.ceil(((pending.resendAt || 0) - Date.now()) / 1000)),
      );
    updateCountdown();
    const interval = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [pending.resendAt]);

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      const message = "Enter the 6-digit code sent to your phone.";
      notifyToast("error", message);
      return;
    }

    setIsVerifying(true);
    try {
      await verifyRegistrationPhone({
        challengeToken: pending.challengeToken,
        otp,
      });
      sessionStorage.removeItem("rentbazarPhoneRegistration");
      navigate("/verify/email");
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsVerifying(false);
    }
  };

  const resend = async () => {
    setIsResending(true);
    try {
      const result = await resendRegistrationPhoneOtp(pending.challengeToken);
      sessionStorage.setItem(
        "rentbazarPhoneRegistration",
        JSON.stringify({ ...pending, resendAt: result.resendAt }),
      );
    } catch (requestError) {
      if (requestError.resendAt) {
        sessionStorage.setItem(
          "rentbazarPhoneRegistration",
          JSON.stringify({ ...pending, resendAt: requestError.resendAt }),
        );
      }
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsResending(false);
    }
  };

  return (
    <VerificationShell
      step={2}
      eyebrow="Step 2 of 5"
      title={hasChallenge ? "Verify your phone" : "Phone verification needed"}
      description={
        hasChallenge
          ? "Enter the 6-digit code sent to your phone to complete signup."
          : "Start with the signup form so we can send a secure code to your phone."
      }
      brandEyebrow="Phone verification"
      brandTitle="One quick check. Then you’re in."
      brandDescription="Confirm your mobile number to complete your secure RentBazar signup."
    >
      {hasChallenge ? (
        <>
          <div className="mb-5 flex items-center gap-4 border-b border-[#e1e9ef] pb-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
              <Phone size={20} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B3D91]">
                Code sent to
              </p>
              <p className="mt-1 text-sm font-bold text-[#0A1F5C]">
                {phone.slice(0, 4)}••••••{phone.slice(-3)}
              </p>
            </div>
            <Link
              to="/signup"
              aria-label="Correct phone number"
              title="Correct phone number"
              className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF]"
            >
              <Pencil size={15} />
            </Link>
          </div>
          <p className="mb-5 text-xs leading-5 text-[#64748B]">
            The code expires in 2 minutes. Do not share it with anyone.
          </p>
          <form onSubmit={verify} className="space-y-4">
            <label className="block text-[13px] font-semibold text-[#0A1F5C]">
              6-digit verification code
              <input
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                required
                className="mt-2 w-full rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-4 py-3 text-center text-lg tracking-[0.35em] text-[#111827] outline-none transition focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20"
              />
            </label>
            <button
              disabled={isVerifying || otp.length !== 6}
              className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[#0B3D91]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isVerifying ? "Verifying..." : "Verify phone"}
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
            <button
              type="button"
              onClick={resend}
              disabled={isResending || secondsRemaining > 0}
              className="flex w-full items-center justify-center gap-2 py-2 text-xs font-bold text-[#0B3D91] transition hover:underline disabled:cursor-not-allowed disabled:text-[#9aabb8]"
            >
              <RotateCw size={14} />
              {isResending
                ? "Sending new code..."
                : secondsRemaining > 0
                  ? `Resend code in 00:${String(secondsRemaining).padStart(2, "0")}`
                  : "Resend verification code"}
            </button>
          </form>
        </>
      ) : (
        <Link
          to="/signup"
          className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110"
        >
          Return to signup <ArrowRight size={17} />
        </Link>
      )}
    </VerificationShell>
  );
}
