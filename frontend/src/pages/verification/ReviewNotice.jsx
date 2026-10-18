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
        <div className="rounded-xl border border-[#bcebd9] bg-[#effbf5] p-4">
          <div className="flex items-center gap-3 font-bold text-[#087b61]">
            <CalendarCheck size={20} /> Verification request received
          </div>
          <p className="mt-2 text-sm leading-6 text-[#52718a]">
            Your account has been sent for review. Our team will verify your
            identity during the scheduled video call.
          </p>
        </div>
        <div className="grid gap-3 rounded-xl bg-[#f4f8fb] p-4 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#087b61]">
            <Clock3 size={18} />{" "}
            {formatAppointment(appointment.scheduledAt) ||
              "Appointment details unavailable"}
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-[#dcebef] bg-white p-4 text-sm leading-6 text-[#52718a]">
          <Mail size={19} className="mt-1 shrink-0 text-[#08a875]" />
          Aap aur admin dono ko meeting details aur secure join link email ki
          gayi hai. Call scheduled time par available hogi.
        </div>
        <Link
          to={meetingPath}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] font-bold text-white"
        >
          <Video size={18} /> Join meeting
        </Link>
      </div>
    </VerificationShell>
  );
}
