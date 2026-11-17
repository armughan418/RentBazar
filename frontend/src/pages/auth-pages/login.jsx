import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../../lib/api";

const NAVY = "#0A1F5C";
const BLUE = "#0B3D91";
const GREEN = "#22B24C";
const heading = "font-['Plus_Jakarta_Sans',sans-serif]";

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/images/logo.png"
        alt=""
        className="h-14 w-14 shrink-0 object-contain"
      />
      <span
        className={`${heading} whitespace-nowrap text-[20px] font-extrabold tracking-[-0.05em]`}
      >
        <span className="text-white">Rent</span>
        <span style={{ color: GREEN }}>Bazar</span>
      </span>
    </div>
  );
}

function DrillIllustration() {
  return (
    <svg viewBox="0 0 120 90" className="h-[90px] w-[120px]" aria-hidden="true">
      <rect x="22" y="8" width="26" height="8" rx="3" fill={GREEN} />
      <rect x="8" y="14" width="64" height="26" rx="12" fill="#12399A" />
      <rect x="18" y="24" width="26" height="5" rx="2.5" fill="#3B6FE0" />
      <rect x="68" y="22" width="12" height="14" rx="2" fill="#B8BFD0" />
      <rect x="80" y="27" width="22" height="4" rx="2" fill="#5B6B8C" />
      <path
        d="M20 38h26v32a6 6 0 0 1-6 6h-14a6 6 0 0 1-6-6V38Z"
        fill="#12399A"
      />
      <rect x="14" y="76" width="32" height="8" rx="3" fill={GREEN} />
    </svg>
  );
}

function CameraIllustration() {
  return (
    <svg viewBox="0 0 100 70" className="h-[70px] w-[100px]" aria-hidden="true">
      <rect x="28" y="2" width="20" height="10" rx="3" fill="#12399A" />
      <rect x="4" y="10" width="92" height="56" rx="10" fill="#0E2A78" />
      <circle cx="46" cy="38" r="20" fill="#1B4BC2" />
      <circle cx="46" cy="38" r="13" fill="#0E2A78" />
      <circle cx="46" cy="38" r="7" fill="#2D6BFF" />
      <circle cx="42" cy="34" r="2.5" fill="#fff" opacity=".8" />
      <circle cx="84" cy="20" r="3" fill={GREEN} />
    </svg>
  );
}

function HeroPanel() {
  return (
    <aside
      className="relative h-[300px] w-full shrink-0 overflow-hidden rounded-b-[38px] text-white lg:h-auto lg:w-[46%] lg:rounded-none"
      style={{
        background:
          "linear-gradient(145deg, #0A1F5C 0%, #123D82 68%, #08768A 100%)",
      }}
    >
      <div
        className="absolute -bottom-[260px] left-[50%] hidden h-[640px] w-[640px] rounded-full lg:block"
        style={{ backgroundColor: "#0B3B8C" }}
      />

      <div
        className="pointer-events-none absolute inset-0 opacity-30 lg:hidden"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,.32) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="relative z-10 flex h-full flex-col px-6 pb-8 pt-6 lg:hidden">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            aria-label="RentBazar home"
            className="rounded-lg bg-[#0A1F5C]/40 pr-2"
          >
            <Logo />
          </Link>
          <div className="flex flex-col gap-2" aria-hidden="true">
            <span className="h-2 w-14 rounded-full bg-[#39D882]" />
            <span className="h-2 w-20 rounded-full bg-[#39D882]" />
            <span className="ml-4 h-2 w-11 rounded-full bg-[#39D882]" />
          </div>
        </div>

        <div className="mt-5 max-w-[360px]">
          <h1
            className={`${heading} text-[30px] font-extrabold leading-[1.08] tracking-[-0.04em]`}
          >
            Your neighbourhood
            <br />
            marketplace, <span style={{ color: GREEN }}>one login away.</span>
          </h1>
          <p className="mt-2 text-[14px] leading-5 text-[#D4DDF2]">
            Your chats, rentals and listings are waiting.
          </p>
        </div>
      </div>

      <div className="relative hidden h-full min-h-screen flex-col px-[54px] pb-12 pt-[45px] lg:flex">
        <Logo />

        <div className="relative mt-20">
          <div className="absolute -left-[54px] top-[6px] flex flex-col gap-[7px]">
            <span
              className="block h-[5px] w-[42px] rounded-r-full"
              style={{ backgroundColor: GREEN }}
            />
            <span
              className="block h-[5px] w-[30px] rounded-r-full"
              style={{ backgroundColor: GREEN }}
            />
            <span
              className="block h-[5px] w-[18px] rounded-r-full"
              style={{ backgroundColor: GREEN }}
            />
          </div>
          <h1
            className={`${heading} text-[44px] font-extrabold leading-[1.02] tracking-[-0.03em]`}
          >
            Your neighbourhood
            <br />
            marketplace, <span style={{ color: GREEN }}>one login away.</span>
          </h1>
          <p className="mt-4 max-w-[450px] text-[17px] leading-[26px] text-[#C7D0EA]">
            Pick up where you left off. Your chats, rentals and listings are
            waiting.
          </p>
        </div>

        <div className="relative mt-9 h-[300px]">
          {/* drill card */}
          <div className="absolute left-0 top-0 w-[235px] overflow-hidden rounded-[20px] bg-white shadow-[0_20px_40px_rgba(0,0,0,0.25)]">
            <div className="relative grid h-[104px] place-items-center bg-[#E6EDFA]">
              <span className="absolute left-2.5 top-2.5 rounded-full bg-[#DDF3E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#177A35]">
                For Rent
              </span>
              <DrillIllustration />
            </div>
            <div className="px-3.5 pb-3.5 pt-3">
              <p className="text-[14px] font-semibold text-[#111827]">
                Bosch Cordless Drill Kit
              </p>
              <div className="mt-1 flex items-end justify-between">
                <p className="text-[19px] font-bold text-[#0A1F5C]">
                  Rs 600{" "}
                  <span className="text-[12px] font-normal text-[#6B7280]">
                    /day
                  </span>
                </p>
                <span className="mb-1 flex items-center gap-1 text-[12px] font-semibold text-[#0B3D91]">
                  <BadgeCheck className="h-4 w-4 fill-[#0B3D91] text-white" />{" "}
                  Verified
                </span>
              </div>
            </div>
          </div>

          {/* camera card */}
          <div className="absolute left-[309px] top-[62px] w-[193px] overflow-hidden rounded-[20px] bg-white shadow-[0_20px_40px_rgba(0,0,0,0.25)]">
            <div className="grid h-[86px] place-items-center bg-[#DDF3E3]">
              <CameraIllustration />
            </div>
            <div className="px-3.5 pb-3.5 pt-3">
              <p className="text-[13px] font-semibold text-[#111827]">
                Canon DSLR + lens
              </p>
              <p className="mt-0.5 text-[16px] font-bold text-[#0A1F5C]">
                Rs 3,500{" "}
                <span className="text-[11px] font-normal text-[#6B7280]">
                  /day
                </span>
              </p>
            </div>
          </div>

          {/* chat card */}
          <div className="absolute left-[35px] top-[200px] w-[278px] rounded-[18px] bg-white p-3 shadow-[0_20px_40px_rgba(0,0,0,0.25)]">
            <p className="w-fit rounded-xl bg-[#EEF1F7] px-3 py-2 text-[12.5px] text-[#374151]">
              Is the drill free this Saturday?
            </p>
            <p
              className="ml-auto mt-2 w-fit rounded-xl px-3 py-2 text-[12.5px] font-medium text-white"
              style={{ backgroundColor: BLUE }}
            >
              Yes! Pickup from Johar Town works.
            </p>
          </div>
        </div>

        <ul className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-10 text-[13px] font-semibold text-[#C7D0EA]">
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: GREEN }} />{" "}
            Verified users
          </li>
          <li className="flex items-center gap-2">
            <Lock className="h-4 w-4" style={{ color: GREEN }} /> Secure
            checkout
          </li>
          <li className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" style={{ color: GREEN }} /> Chat
            with owners
          </li>
        </ul>
      </div>
    </aside>
  );
}

function Field({ id, label, aside, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-[14px] font-semibold text-[#111827]"
        >
          {label}
        </label>
        {aside}
      </div>
      {children}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await loginUser({ email: email.trim(), password });
      if (result.user && !result.user.emailVerified) {
        sessionStorage.setItem(
          "rentbazarRegistration",
          JSON.stringify({
            email: result.user.email,
            phoneNo: result.user.phoneNo,
          }),
        );
        navigate("/verify/email");
      } else {
        navigate("/account");
      }
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputWrap =
    "flex h-[50px] items-center gap-3 rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-4 text-[#4B5563] focus-within:border-[#0B3D91] focus-within:ring-2 focus-within:ring-[#0B3D91]/20";
  const inputCls =
    "w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#8A94A6]";

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC] font-['Inter',sans-serif] text-[#111827] lg:flex-row">
      <HeroPanel />

      <main
        className="relative z-10 -mt-10 flex min-h-[calc(100vh-260px)] flex-1 flex-col overflow-hidden rounded-t-[28px] px-5 pb-4 pt-0 sm:px-10 lg:mt-0 lg:min-h-screen lg:rounded-none lg:px-12 lg:py-8"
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
          className="pointer-events-none absolute -bottom-16 -right-20 z-0 hidden w-[430px] opacity-[0.07] lg:block"
        />

        <div className="relative z-10 flex flex-1 items-start justify-center py-0 lg:items-center lg:py-8">
          <div className="w-full max-w-[440px] rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white px-5 py-7 shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:px-10 sm:py-10">
            <h2
              className={`${heading} text-left text-[26px] font-extrabold tracking-[-0.03em] sm:text-[32px] lg:text-center lg:text-[36px]`}
              style={{ color: NAVY }}
            >
              Welcome back
            </h2>
            <p className="mt-1 text-left text-[14px] leading-6 text-[#4B5563] sm:text-[15px] lg:text-center">
              Sign in to continue to your RentBazar account.
            </p>

            <form
              onSubmit={handleLogin}
              className="mt-5 space-y-4 sm:mt-8 sm:space-y-5"
            >
              <Field id="login-email" label="Email address">
                <div className={inputWrap}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
                    <Mail className="h-[18px] w-[18px]" />
                  </span>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className={inputCls}
                  />
                </div>
              </Field>

              <Field
                id="login-password"
                label="Password"
                aside={
                  <Link
                    to="/forgot-password"
                    className="text-[14px] font-semibold text-[#0B3D91] hover:underline"
                  >
                    Forgot password?
                  </Link>
                }
              >
                <div className={inputWrap}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
                    <Lock className="h-[18px] w-[18px]" />
                  </span>
                  <input
                    id="login-password"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="text-[#71809A] hover:text-[#0B3D91]"
                  >
                    {show ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </Field>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[16px] font-semibold text-white shadow-[0_10px_24px_rgba(11,61,145,0.28)] transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                style={{ backgroundColor: BLUE }}
              >
                {isSubmitting ? "Signing in..." : "Log in"}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-5 text-center text-[14px] text-[#71809A] sm:mt-6">
              New to RentBazar?{" "}
              <Link
                to="/signup"
                className="font-bold text-[#0B3D91] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>

        <ul className="mx-auto flex max-w-[440px] flex-wrap items-center justify-center gap-x-5 gap-y-2 py-2 text-[12px] font-medium text-[#45617B] lg:hidden">
          <li className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#08A875]" />
            Verified users
          </li>
          <li className="flex items-center gap-1.5">
            <Lock className="h-4 w-4 text-[#08A875]" />
            Secure checkout
          </li>
          <li className="flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4 text-[#08A875]" />
            Chat with owners
          </li>
        </ul>

        <footer className="flex items-center justify-center py-2 text-[12px] text-[#8795AA] lg:hidden">
          © 2026 RentBazar
        </footer>
      </main>
    </div>
  );
}
export default Login;
