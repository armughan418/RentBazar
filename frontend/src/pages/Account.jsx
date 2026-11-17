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
      <section className="mx-auto w-full max-w-[560px] overflow-hidden rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white shadow-[0_24px_70px_rgba(10,31,92,0.10)]">
        <header className="flex items-center justify-between border-b border-[#E6EBF3] px-5 py-4 sm:px-8">
        <Link to="/" className="text-xl font-extrabold tracking-[-0.05em]">
          <span className="text-[#0A1F5C]">Rent</span>
          <span className="text-[#22B24C]">Bazar</span>
        </Link>
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Log out"
            title="Log out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF] disabled:opacity-60"
          >
            <LogOut size={17} />
          </button>
        )}
      </header>

        <div className="px-5 py-7 sm:px-8 sm:py-9">
        {user ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B3D91]">
              Your account
            </p>
            <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-[#0A1F5C] sm:text-3xl">
              Welcome, {user.firstName}
            </h1>
            <div className="mt-7 rounded-2xl border border-[#E6EBF3] bg-[#F7F9FD] p-4 sm:p-5">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
                  <UserRound size={20} />
                </span>
                <div className="grid min-w-0 flex-1 gap-x-8 gap-y-5 sm:grid-cols-2">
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
            <h1 className="text-2xl font-extrabold text-[#0A1F5C]">Sign in required</h1>
            <Link
              to="/"
              className="mt-5 inline-flex h-[50px] items-center rounded-xl bg-[#0B3D91] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110"
            >
              Go to login
            </Link>
          </div>
        ) : (
          <p role="status" className="text-sm text-[#64748B]">
            Loading account...
          </p>
        )}
        </div>
      </section>
    </BrandedPageLayout>
  );
}

function AccountField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#71809A]">{label}</p>
      <p className="mt-1 wrap-break-word text-sm font-semibold text-[#111827] capitalize">
        {value || "-"}
      </p>
    </div>
  );
}
