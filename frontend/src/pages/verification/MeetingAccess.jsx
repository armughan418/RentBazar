import { CheckCircle2, Video } from "lucide-react";
import { Link } from "react-router-dom";
import VerificationShell from "./VerificationShell";

export default function MeetingAccess() {
  return (
    <VerificationShell
      step={5}
      eyebrow="Verification meeting"
      title="Join your verification call"
      description="Your meeting link will be active at the appointment time shown in your confirmation email."
    >
      <div className="rounded-xl border border-[#bcebd9] bg-[#effbf5] p-5 text-center">
        <CheckCircle2 className="mx-auto text-[#08a875]" size={40} />
        <h3 className="mt-3 text-xl font-extrabold">You are ready</h3>
        <p className="mt-2 text-sm leading-6 text-[#52718a]">
          Keep your original ID card with you. Join the call from the email
          reminder or this button when the meeting is active.
        </p>
        <button
          type="button"
          className="group mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#18a98a]/20"
        >
          <Video size={18} /> Join verification meeting
        </button>
        <Link
          to="/verification/review"
          className="mt-4 inline-block text-xs font-bold text-[#08a875]"
        >
          Back to appointment details
        </Link>
      </div>
    </VerificationShell>
  );
}
