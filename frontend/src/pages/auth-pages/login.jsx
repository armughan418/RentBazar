import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../../lib/api";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await loginUser({ email, password });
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
      // The API request displays failures through the shared toast provider.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#eef8f8] text-[#12375d] lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative flex h-75 min-h-75 flex-col overflow-hidden px-5 py-5 sm:h-90 sm:min-h-90 sm:px-12 lg:h-auto lg:min-h-screen lg:px-20 lg:py-12">
        <div className="pointer-events-none absolute -left-20 top-[-7rem] h-52 w-52 rounded-full border-[1rem] border-[#1cb7ad]/20 lg:-left-28 lg:top-[-8rem] lg:h-72 lg:w-72 lg:border-[1.4rem]" />
        <div className="pointer-events-none absolute -right-24 top-[-7rem] h-52 w-52 rounded-full border-[1rem] border-[#39d6a1]/35 lg:-right-32 lg:top-[-8rem] lg:h-72 lg:w-72 lg:border-[1.4rem]" />
        <div className="pointer-events-none absolute bottom-[-11rem] left-[-5rem] h-56 w-56 rounded-full border-[1.2rem] border-[#2acb9f]/30 bg-[#e5fbf2] lg:bottom-[-15rem] lg:left-[-7rem] lg:h-[30rem] lg:w-[30rem] lg:border-[1.8rem]" />
        <div className="pointer-events-none absolute bottom-[-8rem] right-[-8rem] h-48 w-48 rounded-full border-[1rem] border-[#5ad7b5]/25 bg-[#e0f8f3] lg:bottom-[-10rem] lg:right-[-11rem] lg:h-[26rem] lg:w-[26rem] lg:border-[1.4rem]" />
        <div className="pointer-events-none absolute left-0 top-[42%] h-2 w-8 rotate-[-38deg] rounded-full bg-[#63d792] sm:h-3 sm:w-12" />
        <div className="pointer-events-none absolute left-8 top-[48%] h-2 w-8 rotate-[-35deg] rounded-full bg-[#28b7d0] sm:h-3 sm:w-12" />

        <Link to="/" className="relative z-10 flex w-fit items-center gap-2">
          <img
            src="/images/logo.png"
            alt="RentBazar"
            className="h-10 w-10 object-contain sm:h-14 sm:w-14"
          />
          <span className="text-xl font-extrabold tracking-[-0.06em] text-[#12375d] sm:text-3xl">
            Rent<span className="text-[#12b88d]">Bazar</span>
          </span>
        </Link>

        <p className="relative z-10 mt-4 hidden pl-14 text-xs font-semibold tracking-[0.16em] text-[#12a982] sm:block sm:pl-16 lg:mt-4">
          YOUR SPACE. YOUR CHOICE.
        </p>

        <div className="relative z-10 mx-auto flex w-full max-w-[22rem] flex-1 items-end justify-center sm:max-w-[30rem] lg:mt-0 lg:max-w-[40rem]">
          <img
            src="/images/tech-travel.png"
            alt="Laptop, camera, travel bag and other rentable items"
            className="max-h-48 w-full object-contain drop-shadow-[0_14px_18px_rgba(22,82,98,0.18)] sm:max-h-60 lg:max-h-[27rem]"
          />
        </div>

        <p className="relative z-10 hidden max-w-md text-sm font-semibold text-[#617b8e] lg:hidden">
          Everything you need, available when you need it.
        </p>
      </section>

      <section className="relative flex min-h-[604px] items-start justify-center overflow-hidden bg-[#f4fbff] px-0 pb-8 sm:px-10 lg:min-h-screen lg:items-center lg:px-16 lg:py-10">
        <div className="pointer-events-none absolute right-[-8rem] top-[-8rem] h-72 w-72 rounded-full border border-[#9be6d1]/40" />
        <div className="pointer-events-none absolute bottom-[-8rem] left-[-8rem] h-64 w-64 rounded-full border border-[#9be6d1]/40" />
        <div className="pointer-events-none absolute -bottom-36 right-[-5rem] h-72 w-72 rounded-full border-[1.2rem] border-[#7be0ae]/35 bg-[#e2faf1]" />

        <div className="relative z-10 w-full max-w-none rounded-t-[1.4rem] bg-white px-6 py-7 shadow-[0_18px_50px_rgba(36,103,137,0.12)] sm:rounded-[1.4rem] sm:px-8 sm:py-9 lg:max-w-[27rem]">
          <div className="mb-7 hidden justify-center sm:flex">
            <div className="flex items-center gap-2">
              <img
                src="/images/logo.png"
                alt="RentBazar"
                className="h-11 w-11 object-contain"
              />
              <span className="text-2xl font-extrabold tracking-[-0.06em] text-[#12375d]">
                Rent<span className="text-[#12b88d]">Bazar</span>
              </span>
            </div>
          </div>

          <div className="mb-7">
            <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[#12375d] sm:text-4xl flex justify-center items-center">
              Welcome <span className="ml-1 text-[#10b98d]">Back</span>
            </h1>
            <p className="mt-2 text-sm text-[#71869a] flex justify-center">
              Log in to continue to your account
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-bold text-[#23415f]"
              >
                Email Address
              </label>
              <div className="flex items-center rounded-lg border border-[#d8e3ed] bg-white transition focus-within:border-[#1ca88f] focus-within:ring-4 focus-within:ring-[#1ca88f]/10">
                <Mail className="ml-3 h-4 w-4 shrink-0 text-[#7c91a4]" />
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="w-full bg-transparent px-3 py-3 text-xs text-[#12375d] outline-none placeholder:text-[#a2b2c0]"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="password"
                  className="text-xs font-bold text-[#23415f]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[10px] font-bold text-[#08a875] transition hover:text-[#087b61]"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="flex items-center rounded-lg border border-[#d8e3ed] bg-white transition focus-within:border-[#1ca88f] focus-within:ring-4 focus-within:ring-[#1ca88f]/10">
                <LockKeyhole className="ml-3 h-4 w-4 shrink-0 text-[#7c91a4]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="w-full min-w-0 bg-transparent px-3 py-3 text-xs text-[#12375d] outline-none placeholder:text-[#a2b2c0]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="mr-3 shrink-0 text-[#7c91a4] transition hover:text-[#0785b5] focus:outline-none focus-visible:text-[#0785b5]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#63798c]">
              <input
                type="checkbox"
                name="remember"
                className="h-4 w-4 accent-[#087dce]"
              />
              Remember me
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#18a98a]/20"
            >
              {isSubmitting ? "Signing in..." : "Log In"}
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#e1e9ef]" />
            <span className="text-[10px] font-semibold text-[#9aabb8]">Or</span>
            <div className="h-px flex-1 bg-[#e1e9ef]" />
          </div>

          <p className="rounded-lg bg-[#f4f8fb] px-3 py-3 text-center text-[10px] text-[#6e8292]">
            Don&apos;t have an account?{" "}
            <Link
              to="/signup"
              className="font-bold text-[#08a875] transition hover:text-[#087b61]"
            >
              Sign Up <ArrowRight className="inline-block" size={12} />
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
