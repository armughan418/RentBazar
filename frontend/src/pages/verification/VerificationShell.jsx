import VerificationTimeline from "./VerificationTimeline";
import BrandedPageLayout from "../BrandedPageLayout";

export default function VerificationShell({
  step,
  eyebrow,
  title,
  description,
  brandEyebrow = "Secure onboarding",
  brandTitle = "One more step to get verified.",
  brandDescription = "We verify every member so RentBazar stays trusted for everyone.",
  children,
}) {
  return (
    <BrandedPageLayout
      eyebrow={brandEyebrow}
      title={brandTitle}
      description={brandDescription}
    >
      <section className="mx-auto w-full max-w-140 rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white p-5 shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:p-8 lg:p-10">
        <div className="mb-7">
          <VerificationTimeline currentStep={step} />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0B3D91]">
          {eyebrow}
        </p>
        <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-[#0A1F5C] sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#64748B]">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
    </BrandedPageLayout>
  );
}
