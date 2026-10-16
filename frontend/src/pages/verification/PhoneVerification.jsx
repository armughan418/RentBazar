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
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e4f7ef] text-[#078b68]">
              <Phone size={20} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#08a875]">
                Code sent to
              </p>
              <p className="mt-1 text-sm font-bold text-[#12375d]">
                {phone.slice(0, 4)}••••••{phone.slice(-3)}
              </p>
            </div>
            <Link
              to="/signup"
              aria-label="Correct phone number"
              title="Correct phone number"
              className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d8e3ed] text-[#52718a] transition hover:border-[#08a875] hover:text-[#08a875]"
            >
              <Pencil size={15} />
            </Link>
          </div>
          <p className="mb-5 text-xs leading-5 text-[#71869a]">
            The code expires in 2 minutes. Do not share it with anyone.
          </p>
          <form onSubmit={verify} className="space-y-4">
            <label className="block text-xs font-bold text-[#23415f]">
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
                className="mt-2 w-full rounded-lg border border-[#d8e3ed] px-4 py-3 text-center text-lg tracking-[0.35em] outline-none transition focus:border-[#1ca88f] focus:ring-4 focus:ring-[#1ca88f]/10"
              />
            </label>
            <button
              disabled={isVerifying || otp.length !== 6}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#18a98a]/20 disabled:cursor-not-allowed disabled:opacity-60"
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
              className="flex w-full items-center justify-center gap-2 py-2 text-xs font-bold text-[#08a875] transition hover:text-[#087b61] disabled:cursor-not-allowed disabled:text-[#9aabb8]"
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
          className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          Return to signup <ArrowRight size={17} />
        </Link>
      )}
    </VerificationShell>
  );
}
