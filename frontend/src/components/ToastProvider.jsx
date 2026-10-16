import { useCallback, useEffect, useRef, useState } from "react";
import { CircleCheck, CircleX, TriangleAlert, X } from "lucide-react";
import { toastEventName } from "../lib/toast";

const Toast = ({ id, type, message, onDismiss }) => {
  const isError = type === "error";
  const isWarning = type === "warning";

  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(id), 6000);
    return () => window.clearTimeout(timeout);
  }, [id, onDismiss]);

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-4 shadow-[0_12px_40px_rgba(18,55,93,0.18)] ${
        isError
          ? "border-red-200"
          : isWarning
            ? "border-amber-200"
            : "border-emerald-200"
      }`}
    >
      {isError ? (
        <CircleX className="mt-0.5 shrink-0 text-red-600" size={20} />
      ) : isWarning ? (
        <TriangleAlert className="mt-0.5 shrink-0 text-amber-600" size={20} />
      ) : (
        <CircleCheck className="mt-0.5 shrink-0 text-emerald-600" size={20} />
      )}
      <p
        className={`min-w-0 flex-1 text-sm font-semibold leading-5 ${
          isError
            ? "text-red-800"
            : isWarning
              ? "text-amber-800"
              : "text-emerald-800"
        }`}
      >
        {message}
      </p>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded p-0.5 text-[#71869a] transition hover:bg-slate-100 hover:text-[#12375d]"
      >
        <X size={17} />
      </button>
    </div>
  );
};

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const exitingIds = useRef(new Set());

  const dismiss = useCallback((id) => {
    if (exitingIds.current.has(id)) return;
    exitingIds.current.add(id);
    setToasts((current) =>
      current.map((toast) =>
        toast.id === id ? { ...toast, isExiting: true } : toast,
      ),
    );
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
      exitingIds.current.delete(id);
    }, 220);
  }, []);

  useEffect(() => {
    const handleToast = (event) => {
      const { type, message } = event.detail || {};
      if (!message) return;

      const toast = {
        id: ++nextId.current,
        type: ["error", "warning"].includes(type) ? type : "success",
        message,
      };
      setToasts((current) => [...current.slice(-3), toast]);
    };

    window.addEventListener(toastEventName, handleToast);
    return () => window.removeEventListener(toastEventName, handleToast);
  }, []);

  return (
    <>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-3 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={toast.isExiting ? "toast-exit" : undefined}
          >
            <Toast
              id={toast.id}
              type={toast.type}
              message={toast.message}
              onDismiss={dismiss}
            />
          </div>
        ))}
      </div>
    </>
  );
}
