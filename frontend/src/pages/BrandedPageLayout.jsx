import { Link } from "react-router-dom";

export default function BrandedPageLayout({
  children,
  eyebrow,
  title,
  description,
}) {
  return (
    <main className="flex min-h-screen flex-col bg-[#F4F7FC] font-['Inter',sans-serif] text-[#111827] lg:flex-row">
      <aside
        className="relative flex h-[280px] shrink-0 flex-col overflow-hidden rounded-b-[36px] px-6 py-6 text-white lg:h-auto lg:min-h-screen lg:w-[46%] lg:rounded-none lg:px-14 lg:py-11"
        style={{
          background:
            "linear-gradient(145deg, #0A1F5C 0%, #123D82 68%, #08768A 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30 lg:hidden"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,.32) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="relative z-10 flex items-center justify-between lg:block">
          <Link
            to="/"
            className="flex w-fit items-center gap-2.5 rounded-lg bg-[#0A1F5C]/40 pr-2"
          >
            <img
              src="/images/logo.png"
              alt=""
              className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
            />
            <span className="whitespace-nowrap text-xl font-extrabold tracking-[-0.05em] sm:text-2xl">
              <span className="text-white">Rent</span>
              <span className="text-[#22B24C]">Bazar</span>
            </span>
          </Link>
          <span className="hidden text-[11px] font-semibold tracking-[0.16em] text-[#C7D0EA] lg:ml-[4.25rem] lg:mt-1 lg:block">
            YOUR SPACE. YOUR CHOICE.
          </span>
        </div>

        <div className="relative z-10 mt-5 max-w-xl lg:mt-24">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#39D882] lg:text-xs">
            {eyebrow}
          </p>
          <h1 className="text-[27px] font-extrabold leading-[1.08] tracking-[-0.05em] sm:text-3xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-5 text-[#D4DDF2] sm:text-base lg:mt-4 lg:leading-7">
            {description}
          </p>
        </div>

        <img
          src="/images/tech-travel.png"
          alt="Laptop, camera, travel bag and other rentable items"
          className="absolute -bottom-5 right-0 hidden w-[86%] max-w-[34rem] object-contain opacity-85 drop-shadow-[0_20px_24px_rgba(0,0,0,0.2)] lg:block"
        />
      </aside>

      <section
        className="relative -mt-7 flex min-h-[calc(100vh-250px)] flex-1 items-center justify-center overflow-hidden rounded-t-[28px] px-5 pb-8 pt-7 sm:px-10 lg:mt-0 lg:min-h-screen lg:rounded-none lg:px-12 lg:py-10"
        style={{
          background:
            "linear-gradient(135deg, #F2F5FC 0%, #F4F7FC 58%, #DDF4EB 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-36 -top-44 h-[340px] w-[340px] rounded-full border border-[#CBD7EB]/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -right-32 h-[390px] w-[390px] rounded-full border-[34px] border-[#DDE7F4]/70"
        />
        <img
          src="/images/logo.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-20 hidden w-[430px] opacity-[0.06] lg:block"
        />
        <div className="relative z-10 w-full">{children}</div>
      </section>
    </main>
  );
}
