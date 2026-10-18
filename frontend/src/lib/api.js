import { notifyToast } from "./toast";

const configuredApiUrl = new URL(
  import.meta.env.VITE_API_URL || "http://localhost:5000/api",
);
const localHosts = new Set(["localhost", "127.0.0.1"]);

if (
  typeof window !== "undefined" &&
  localHosts.has(window.location.hostname) &&
  localHosts.has(configuredApiUrl.hostname)
) {
  configuredApiUrl.hostname = window.location.hostname;
}

const API_BASE_URL = configuredApiUrl.toString().replace(/\/$/, "");

async function request(path, options = {}, authToken) {
  const headers = { ...(options.headers || {}) };
  const token =
    authToken ||
    (() => {
      try {
        return sessionStorage.getItem("rentbazarToken");
      } catch {
        return null;
      }
    })();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(typeof FormData !== "undefined" && options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers,
    });
  } catch {
    const error = new Error(
      "Unable to connect to RentBazar. Check your connection and try again.",
    );
    notifyToast("error", error.message);
    throw error;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      data.message || "Something went wrong. Please try again.",
    );
    error.retryAfterSeconds = data.retryAfterSeconds;
    error.resendAt = data.resendAt;
    error.attemptsRemaining = data.attemptsRemaining;
    notifyToast("error", error.message);
    throw error;
  }

  if (options.method && options.method !== "GET" && data.message) {
    if (data.warning) {
      notifyToast(
        "warning",
        typeof data.warning === "string"
          ? data.warning
          : data.warning.message || data.message,
      );
    } else if (data.success) {
      notifyToast("success", data.message);
    }
  }

  return data;
}

const rememberToken = async (promise) => {
  const result = await promise;
  if (result.token) sessionStorage.setItem("rentbazarToken", result.token);
  return result;
};

export const loginUser = (credentials) =>
  rememberToken(
    request("/users/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  );

export const registerUser = (userData) =>
  request("/users/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const verifyRegistrationPhone = ({ challengeToken, otp }) =>
  rememberToken(
    request("/users/register/verify-phone", {
      method: "POST",
      body: JSON.stringify({ challengeToken, otp }),
    }),
  );

export const resendRegistrationPhoneOtp = (challengeToken) =>
  request("/users/register/resend-phone-otp", {
    method: "POST",
    body: JSON.stringify({ challengeToken }),
  });

export const uploadImage = (file, imageType) => {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    const error = new Error("Choose a JPG, PNG, or WEBP image to upload.");
    notifyToast("error", error.message);
    return Promise.reject(error);
  }
  if (file.size > 5 * 1024 * 1024) {
    const error = new Error("Image must be 5 MB or smaller.");
    notifyToast("error", error.message);
    return Promise.reject(error);
  }

  return request("/users/upload-signature", {
    method: "POST",
    body: JSON.stringify({ imageType }),
  }).then(async (uploadConfig) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", uploadConfig.apiKey);
    formData.append("timestamp", String(uploadConfig.timestamp));
    formData.append("folder", uploadConfig.folder);
    formData.append("type", uploadConfig.type);
    formData.append("signature", uploadConfig.signature);

    let response;
    try {
      response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadConfig.cloudName)}/image/upload`,
        { method: "POST", body: formData },
      );
    } catch {
      const error = new Error(
        "Unable to connect to image storage. Check your connection and try again.",
      );
      notifyToast("error", error.message);
      throw error;
    }
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.secure_url) {
      const error = new Error(
        result.error?.message || "Cloudinary could not upload this image.",
      );
      notifyToast("error", error.message);
      throw error;
    }

    return {
      success: true,
      imageUrl: result.secure_url,
      imageType,
    };
  });
};

export const logoutUser = async () => {
  try {
    return await request("/users/logout", { method: "POST" });
  } finally {
    sessionStorage.removeItem("rentbazarToken");
  }
};

export const getCurrentUser = () => request("/users/me");

export const sendEmailOtp = () =>
  request("/users/send-email-otp", { method: "POST" });

export const verifyEmailOtp = (otp) =>
  request("/users/verify-email-otp", {
    method: "POST",
    body: JSON.stringify({ otp }),
  });

export const requestPasswordReset = (email) =>
  request("/users/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

export const verifyPasswordResetOtp = (email, otp) =>
  request("/users/verify-password-reset-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });

export const resetPassword = (resetToken, password) =>
  request("/users/reset-password", {
    method: "POST",
    body: JSON.stringify({ resetToken, password }),
  });

export const scheduleVerificationAppointment = (scheduledAt) =>
  request("/users/verification-appointment", {
    method: "POST",
    body: JSON.stringify({ scheduledAt }),
  });

export const scheduleMeetingForUser = (userId, scheduledAt, adminToken) =>
  request(
    `/admin/meetings/${encodeURIComponent(userId)}`,
    {
      method: "POST",
      body: JSON.stringify({ scheduledAt }),
    },
    adminToken,
  );

export const getMeetingInvite = (token) =>
  request(`/users/meeting/${encodeURIComponent(token)}`);

export const getMeetingSocketUrl = () =>
  API_BASE_URL.replace(/\/api\/?$/, "");
