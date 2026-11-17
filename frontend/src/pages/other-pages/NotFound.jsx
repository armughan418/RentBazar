import { ArrowLeft, ArrowRight, Home, SearchX } from "lucide-react";
import { Link } from "react-router-dom";
import BrandedPageLayout from "../BrandedPageLayout";

export default function NotFound() {
  return (
    <BrandedPageLayout
      eyebrow="Oops, wrong turn"
      title="This page took a detour."
      description="The page you are looking for may have moved, or the link may be incorrect."
    >
      <section className="mx-auto w-full max-w-[440px] rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white px-6 py-8 text-center shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:px-10 sm:py-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8EEFF] text-[#0B3D91]">
          <SearchX size={32} strokeWidth={1.8} />
        </div>
        <p className="mt-5 text-6xl font-extrabold tracking-[-0.08em] text-[#0A1F5C] sm:text-7xl">
          404
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.04em] text-[#0A1F5C]">
          Page not found
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#64748B]">
          The page you are looking for may have moved, or the link may be
          incorrect.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/"
            className="group inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B3D91] px-4 text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110"
          >
            <Home size={16} /> Go home
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex h-[50px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-4 text-sm font-bold text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF]"
          >
            <ArrowLeft size={16} /> Go back
          </button>
        </div>
      </section>
    </BrandedPageLayout>
  );
}
