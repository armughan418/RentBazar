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
        <button
          disabled={isScheduling}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] font-bold text-white disabled:opacity-60"
        >
          {isScheduling ? "Scheduling..." : "Confirm appointment"}{" "}
          <CalendarDays size={17} />
        </button>
      </form>
    </VerificationShell>
  );
}
