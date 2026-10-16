const TOAST_EVENT = "rentbazar:toast";

export const notifyToast = (type, message) => {
  if (typeof window === "undefined" || !message) return;

  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: { type, message },
    }),
  );
};

export const toastEventName = TOAST_EVENT;
