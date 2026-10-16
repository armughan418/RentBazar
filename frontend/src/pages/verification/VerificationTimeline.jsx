import { Check } from "lucide-react";

const stages = ["Register", "Phone", "Email", "Schedule", "Review"];

export default function VerificationTimeline({ currentStep }) {
  return (
    <div className="grid grid-cols-5 gap-1 sm:gap-3">
      {stages.map((label, index) => {
        const item = index + 1;
        const complete = item < currentStep;
        const current = item === currentStep;

        return (
          <div key={label} className="relative text-center">
            {index > 0 && (
              <span
                className={`absolute right-1/2 top-4 -z-0 h-0.5 w-full ${complete || current ? "bg-[#12b88d]" : "bg-[#dcebef]"}`}
              />
            )}
            <span
              className={`relative z-10 mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 text-[10px] font-bold sm:text-xs ${complete ? "border-[#12b88d] bg-[#12b88d] text-white" : current ? "border-[#12b88d] bg-white text-[#08a875]" : "border-[#dcebef] bg-white text-[#9aabb8]"}`}
            >
              {complete ? <Check size={15} strokeWidth={3} /> : item}
            </span>
            <span
              className={`mt-2 block text-[9px] font-bold sm:text-xs ${complete || current ? "text-[#087b61]" : "text-[#9aabb8]"}`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
