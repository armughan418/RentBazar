import { useState } from "react";
import { CalendarDays, Clock3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { scheduleVerificationAppointment } from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import VerificationShell from "./VerificationShell";

const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Karachi",
}).format(new Date());

export default function ScheduleVerification() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [isScheduling, setIsScheduling] = useState(false);
  const navigate = useNavigate();

  const schedule = async (event) => {
    event.preventDefault();
    if (!date || !time) return;
    const scheduledAt = new Date(`${date}T${time}:00+05:00`);
    if (scheduledAt.getTime() <= Date.now()) {
      notifyToast("error", "Choose a meeting time in the future.");
      return;
    }

    setIsScheduling(true);
    try {
      const result = await scheduleVerificationAppointment(
        scheduledAt.toISOString(),
      );
      const meetingToken = new URL(result.meetingUrl).searchParams.get("token");
      sessionStorage.setItem(
        "rentbazarVerificationAppointment",
        JSON.stringify({
          date,
          time,
          scheduledAt: result.scheduledAt,
          meetingToken,
        }),
      );
      navigate("/verification/review");
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsScheduling(false);
    }
  };

  return (
    <VerificationShell
      step={4}
      eyebrow="Verification appointment"
      title="Pick a date and time"
      description="Choose a convenient slot for your video verification call. Times are shown in Pakistan time."
    >
      <form onSubmit={schedule} className="space-y-4">
        <label className="block text-xs font-bold" htmlFor="appointment-date">
          Preferred date
          <span className="relative mt-2 block">
            <CalendarDays
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0B3D91]"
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
              className="w-full cursor-pointer rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-10 py-3 text-sm text-[#111827] outline-none transition hover:border-[#0B3D91] focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20"
            />
          </span>
        </label>
        <label className="block text-xs font-bold" htmlFor="appointment-time">
          Preferred time
          <span className="relative mt-2 block">
            <Clock3
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0B3D91]"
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
              className="w-full cursor-pointer rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-10 py-3 text-sm text-[#111827] outline-none transition hover:border-[#0B3D91] focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20"
            />
          </span>
        </label>
        <button
          disabled={isScheduling}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isScheduling ? "Scheduling..." : "Confirm appointment"}{" "}
          <CalendarDays size={17} />
        </button>
      </form>
    </VerificationShell>
  );
}
