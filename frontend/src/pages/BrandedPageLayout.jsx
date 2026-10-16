import { Link } from "react-router-dom";

export default function BrandedPageLayout({
  children,
  eyebrow,
  title,
  description,
}) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#eef8f8] text-[#12375d] lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <aside className="relative flex h-75 min-h-75 flex-col overflow-hidden px-5 py-5 sm:h-90 sm:min-h-90 sm:px-12 lg:h-auto lg:min-h-screen lg:px-16 lg:py-12">
        <div className="pointer-events-none absolute -left-20 -top-28 h-56 w-56 rounded-full border-[1.2rem] border-[#1cb7ad]/20 lg:-left-28 lg:-top-32 lg:h-72 lg:w-72 lg:border-[1.4rem]" />
        <div className="pointer-events-none absolute -bottom-36 -left-20 h-64 w-64 rounded-full border-[1.4rem] border-[#2acb9f]/30 bg-[#e5fbf2] lg:-bottom-52 lg:-left-36 lg:h-120 lg:w-120 lg:border-[1.8rem]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full border-[1.2rem] border-[#39d6a1]/30 lg:-right-40 lg:-top-32 lg:h-72 lg:w-72 lg:border-[1.4rem]" />

        <Link to="/" className="relative z-10 flex w-fit items-center gap-2">
          <img
            src="/images/logo.png"
            alt="RentBazar"
            className="h-10 w-10 object-contain sm:h-14 sm:w-14"
          />
          <span className="text-xl font-extrabold tracking-[-0.06em] sm:text-3xl">
            Rent<span className="text-[#12b88d]">Bazar</span>
          </span>
        </Link>
        <p className="relative z-10 mt-4 hidden pl-12 text-xs font-semibold tracking-[0.16em] text-[#12a982] sm:block sm:pl-16 lg:mt-4">
          YOUR SPACE. YOUR CHOICE.
        </p>

        <div className="relative z-10 mt-5 hidden max-w-xl lg:block">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#12a982]">
            {eyebrow}
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.02] tracking-[-0.06em]">
            {title}
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-[#617b8e]">
            {description}
          </p>
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[24rem] flex-1 items-end justify-center lg:max-w-136">
          <img
            src="/images/tech-travel.png"
            alt="Laptop, camera, travel bag and other rentable items"
            className="max-h-48 w-full object-contain drop-shadow-[0_14px_18px_rgba(22,82,98,0.18)] sm:max-h-60 lg:max-h-80"
          />
        </div>
      </aside>

      <section className="relative flex min-h-[calc(100vh-300px)] items-center justify-center overflow-hidden bg-[#f4fbff] px-5 py-8 sm:min-h-[calc(100vh-360px)] sm:px-10 lg:min-h-screen lg:px-12 lg:py-10">
        <div className="pointer-events-none absolute -bottom-32 -left-28 h-64 w-64 rounded-full border border-[#9be6d1]/50" />
        <div className="relative z-10 w-full">{children}</div>
      </section>
    </main>
  );
}
