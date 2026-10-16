import { useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import VerificationShell from "./VerificationShell";
const today = new Date().toISOString().split("T")[0];

export default function ScheduleVerification() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [scheduled] = useState(false);
  const navigate = useNavigate();

  const schedule = (event) => {
    event.preventDefault();
    if (!date || !time) return;
    sessionStorage.setItem(
      "rentbazarVerificationAppointment",
      JSON.stringify({ date, time }),
    );
    navigate("/verification/review");
  };

  return (
    <VerificationShell
      step={4}
      eyebrow="Verification appointment"
      title="Pick a date and time"
      description="Choose a convenient slot for your video verification call."
    >
      {scheduled ? (
        <div className="rounded-xl border border-[#bcebd9] bg-[#effbf5] p-5 text-center">
          <CheckCircle2 className="mx-auto text-[#08a875]" size={38} />
          <h3 className="mt-3 text-xl font-extrabold">Appointment reserved</h3>
          <p className="mt-2 text-sm leading-6 text-[#52718a]">
            A meeting reminder email will be sent before your appointment.
          </p>
          <div className="mt-4 flex justify-center gap-4 text-sm font-bold text-[#087b61]">
            <span>
              <CalendarDays className="mr-1 inline" size={16} />
              {date}
            </span>
            <span>
              <Clock3 className="mr-1 inline" size={16} />
              {time}
            </span>
          </div>
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#71869a]">
            <Video size={16} />
            Keep your original ID card ready for the call.
          </div>
        </div>
      ) : (
        <form onSubmit={schedule} className="space-y-4">
          <label className="block text-xs font-bold" htmlFor="appointment-date">
            Preferred date
            <span className="relative mt-2 block">
              <CalendarDays
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#08a875]"
                size={18}
              />
              <input
                id="appointment-date"
                type="date"
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                onClick={(event) => event.currentTarget.showPicker?.()}
                required
                className="w-full cursor-pointer rounded-lg border border-[#d8e3ed] bg-white px-10 py-3 text-sm outline-none transition hover:border-[#1ca88f] focus:border-[#1ca88f] focus:ring-4 focus:ring-[#1ca88f]/10"
              />
            </span>
          </label>
          <label className="block text-xs font-bold" htmlFor="appointment-time">
            Preferred time
            <span className="relative mt-2 block">
              <Clock3
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#08a875]"
                size={18}
              />
              <input
                id="appointment-time"
                type="time"
                min="00:00"
                max="23:59"
                step="60"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                onClick={(event) => event.currentTarget.showPicker?.()}
                required
                className="w-full cursor-pointer rounded-lg border border-[#d8e3ed] bg-white px-10 py-3 text-sm outline-none transition hover:border-[#1ca88f] focus:border-[#1ca88f] focus:ring-4 focus:ring-[#1ca88f]/10"
              />
            </span>
          </label>
          <button className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] font-bold text-white">
            Confirm appointment <CalendarDays size={17} />
          </button>
        </form>
      )}
    </VerificationShell>
  );
}
