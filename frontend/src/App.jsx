import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useLocation } from "react-router-dom";
import Login from "./pages/auth-pages/login";
import Register from "./pages/auth-pages/register";
import ForgotPassword from "./pages/auth-pages/ForgotPassword";
import ResetPassword from "./pages/auth-pages/ResetPassword";
import Account from "./pages/Account";
import NotFound from "./pages/other-pages/NotFound";
import PhoneVerification from "./pages/verification/PhoneVerification";
import EmailVerification from "./pages/verification/EmailVerification";
import ReviewNotice from "./pages/verification/ReviewNotice";
import ScheduleVerification from "./pages/verification/ScheduleVerification";
import MeetingAccess from "./pages/verification/MeetingAccess";
import ToastProvider from "./components/ToastProvider";

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <div key={location.pathname} className="page-transition">
      <Routes location={location}>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/account" element={<Account />} />
        <Route path="/verify/phone" element={<PhoneVerification />} />
        <Route path="/verify/email" element={<EmailVerification />} />
        <Route path="/verification/review" element={<ReviewNotice />} />
        <Route path="/verification/meeting" element={<MeetingAccess />} />
        <Route
          path="/verification/schedule"
          element={<ScheduleVerification />}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AnimatedRoutes />
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
