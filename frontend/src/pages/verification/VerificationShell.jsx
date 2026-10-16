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
      <section className="mx-auto w-full max-w-140 rounded-3xl bg-white p-6 shadow-[0_18px_50px_rgba(36,103,137,0.12)] sm:p-10">
        <div className="mb-8">
          <VerificationTimeline currentStep={step} />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#08a875]">
          {eyebrow}
        </p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71869a]">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
    </BrandedPageLayout>
  );
}
