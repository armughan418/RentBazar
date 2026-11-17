import { CalendarCheck, Clock3, Mail, Video } from "lucide-react";
import { Link } from "react-router-dom";
import VerificationShell from "./VerificationShell";

const formatAppointment = (scheduledAt) => {
  if (!scheduledAt) return null;
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(new Date(scheduledAt));
};

export default function ReviewNotice() {
  let appointment = {};
  try {
    appointment = JSON.parse(
      sessionStorage.getItem("rentbazarVerificationAppointment") || "{}",
    );
  } catch {
    appointment = {};
  }
  const meetingPath = appointment.meetingToken
    ? `/verification/meeting?token=${encodeURIComponent(appointment.meetingToken)}`
    : "/verification/schedule";

  return (
    <VerificationShell
      step={5}
      eyebrow="Step 5 of 5"
      title="Your account is under review"
      description="Your verification appointment is confirmed. Please join the meeting at your selected time with your original ID card."
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-[#BCEBD0] bg-[#EFFBF3] p-4">
          <div className="flex items-center gap-3 font-bold text-[#177A35]">
            <CalendarCheck size={20} /> Verification request received
          </div>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">
            Your account has been sent for review. Our team will verify your
            identity during the scheduled video call.
          </p>
        </div>
        <div className="grid gap-3 rounded-xl bg-[#F3F5F9] p-4 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B3D91]">
            <Clock3 size={18} />{" "}
            {formatAppointment(appointment.scheduledAt) ||
              "Appointment details unavailable"}
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-[#E6EBF3] bg-[#F7F9FD] p-4 text-sm leading-6 text-[#64748B]">
          <Mail size={19} className="mt-1 shrink-0 text-[#0B3D91]" />
          Aap aur admin dono ko meeting details aur secure join link email ki
          gayi hai. Call scheduled time par available hogi.
        </div>
        <Link
          to={meetingPath}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110"
        >
          <Video size={18} /> Join meeting
        </Link>
      </div>
    </VerificationShell>
  );
}
