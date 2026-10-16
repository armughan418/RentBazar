import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";
import { getCurrentUser, logoutUser } from "../lib/api";
import BrandedPageLayout from "./BrandedPageLayout";

export default function Account() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    getCurrentUser()
      .then((result) => {
        if (isMounted) setUser(result.user);
      })
      .catch((requestError) => {
        if (isMounted) setError(requestError.message);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setError("");
    try {
      await logoutUser();
      navigate("/");
    } catch (requestError) {
      setError(requestError.message);
      setIsLoggingOut(false);
    }
  };

  return (
    <BrandedPageLayout
      eyebrow="Your RentBazar account"
      title="Everything you need, all in one place."
      description="Manage your account details and keep your rental journey moving."
    >
      <header className="flex items-center justify-between border-b border-[#dce9eb] bg-white px-5 py-4 sm:px-10">
        <Link to="/" className="text-xl font-extrabold">
          Rent<span className="text-[#12b88d]">Bazar</span>
        </Link>
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Log out"
            title="Log out"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d8e3ed] text-[#52718a] transition hover:border-[#08a875] hover:text-[#08a875] disabled:opacity-60"
          >
            <LogOut size={17} />
          </button>
        )}
      </header>

      <section className="mx-auto max-w-3xl px-5 py-12 sm:px-10">
        {user ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#08a875]">
              Your account
            </p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
              Welcome, {user.firstName}
            </h1>
            <div className="mt-8 border-y border-[#cfdfdf] py-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#dff5ed] text-[#078b68]">
                  <UserRound size={20} />
                </span>
                <div className="grid gap-x-12 gap-y-5 sm:grid-cols-2">
                  <AccountField label="Name" value={user.fullName} />
                  <AccountField label="Email" value={user.email} />
                  <AccountField label="Phone" value={user.phoneNo} />
                  <AccountField
                    label="Account status"
                    value={user.accountStatus}
                  />
                </div>
              </div>
            </div>
          </>
        ) : error ? (
          <div role="status">
            <h1 className="text-2xl font-extrabold">Sign in required</h1>
            <Link
              to="/"
              className="mt-5 inline-flex h-11 items-center rounded-lg bg-[#0879c9] px-5 text-sm font-bold text-white"
            >
              Go to login
            </Link>
          </div>
        ) : (
          <p role="status" className="text-sm text-[#71869a]">
            Loading account...
          </p>
        )}
      </section>
    </BrandedPageLayout>
  );
}

function AccountField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#71869a]">{label}</p>
      <p className="mt-1 wrap-break-word text-sm font-bold capitalize">
        {value || "-"}
      </p>
    </div>
  );
}
