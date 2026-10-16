import { ArrowLeft, ArrowRight, Home, SearchX } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#eef8f8] px-5 py-10 text-[#12375d] sm:px-10">
      <div className="pointer-events-none absolute -left-32 -top-32 h-72 w-72 rounded-full border-[1.4rem] border-[#1cb7ad]/20" />
      <div className="pointer-events-none absolute -bottom-44 -right-32 h-[30rem] w-[30rem] rounded-full border-[1.8rem] border-[#2acb9f]/25 bg-[#e5fbf2]" />
      <div className="pointer-events-none absolute right-[-4rem] top-[-5rem] h-56 w-56 rounded-full border border-[#9be6d1]/60" />

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <section className="text-center lg:text-left">
          <Link
            to="/"
            className="mx-auto flex w-fit items-center gap-2 lg:mx-0"
          >
            <img
              src="/images/logo.png"
              alt="RentBazar"
              className="h-12 w-12 object-contain"
            />
            <span className="text-2xl font-extrabold tracking-[-0.06em]">
              Rent<span className="text-[#12b88d]">Bazar</span>
            </span>
          </Link>

          <div className="mt-12 flex justify-center lg:justify-start">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-[#0b8fbd] shadow-[0_15px_40px_rgba(36,103,137,0.12)]">
              <SearchX size={40} strokeWidth={1.7} />
            </div>
          </div>

          <p className="mt-7 text-sm font-bold uppercase tracking-[0.2em] text-[#08a875]">
            Oops, wrong turn
          </p>
          <h1 className="mt-3 text-6xl font-extrabold tracking-[-0.08em] text-[#12375d] sm:text-8xl">
            404
          </h1>
          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.04em] sm:text-3xl">
            Page not found
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[#71869a] lg:mx-0 sm:text-base">
            The page you are looking for may have moved, or the link may be
            incorrect.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link
              to="/"
              className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl"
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
              className="inline-flex items-center gap-2 rounded-lg border border-[#cfe0e7] bg-white px-5 py-3 text-sm font-bold text-[#52718a] transition hover:border-[#08a875] hover:text-[#08a875]"
            >
              <ArrowLeft size={16} /> Go back
            </button>
          </div>
        </section>

        <section className="relative flex min-h-[19rem] items-end justify-center overflow-hidden rounded-[2rem] bg-white/65 px-6 pt-8 shadow-[0_18px_50px_rgba(36,103,137,0.08)] sm:min-h-[25rem] sm:px-10">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border-[1.2rem] border-[#61ddb0]/35 bg-[#e6faf1]" />
          <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full border-[1.4rem] border-[#73dbe9]/30 bg-[#e9faff]" />
          <img
            src="/images/tech-travel.png"
            alt="Rentable items"
            className="relative z-10 w-full max-w-[32rem] object-contain drop-shadow-[0_22px_24px_rgba(22,82,98,0.16)]"
          />
        </section>
      </div>
    </main>
  );
}
