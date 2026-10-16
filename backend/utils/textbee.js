const TEXTBEE_SEND_URL = "https://api.textbee.dev/api/v1/gateway/send-sms";

class TextBeeError extends Error {
  constructor(
    code,
    statusCode,
    message = "TextBee could not accept the SMS request",
  ) {
    super(message);
    this.name = "TextBeeError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const createTextBeeClient = ({
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
} = {}) => {
  const sendSms = async (recipient, message) => {
    const apiKey = env.TEXTBEE_API_KEY?.trim();
    const deviceId = env.TEXTBEE_DEVICE_ID?.trim();

    if (!apiKey || !deviceId) {
      throw new TextBeeError("configuration", 503);
    }
    if (
      typeof recipient !== "string" ||
      !/^\+[1-9]\d{7,14}$/.test(recipient) ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      throw new TextBeeError("invalid_request", 400);
    }

    let response;
    try {
      response = await fetchImpl(TEXTBEE_SEND_URL, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipients: [recipient],
          message,
          deviceId,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new TextBeeError("network", 502);
    }

    let body;
    try {
      body = await response.json();
    } catch {
      if (response.ok) {
        throw new TextBeeError("invalid_response", 502);
      }
      body = {};
    }

    if (!response.ok) {
      const providerError = body?.error;
      const reason =
        body?.message ||
        (typeof providerError === "string"
          ? providerError
          : providerError?.message) ||
        "TextBee rejected the SMS request";
      throw new TextBeeError(
        body?.code || providerError?.code || "provider_rejected",
        response.status || 502,
        reason,
      );
    }

    const result = body?.data;
    const warning = result?.warning;
    if (warning) {
      throw new TextBeeError(
        warning.code || "provider_warning",
        502,
        warning.message || "TextBee reported a problem with SMS delivery",
      );
    }

    const successCount = result?.successCount;
    const failureCount = result?.failureCount;
    const hasFailures =
      typeof failureCount === "number" && failureCount > 0;
    const acceptedByCounts =
      typeof successCount === "number" &&
      successCount > 0 &&
      (failureCount === undefined || failureCount === 0);
    const accepted =
      result?.success !== false &&
      !hasFailures &&
      (result?.success === true || acceptedByCounts);

    if (!accepted) {
      throw new TextBeeError(
        "provider_rejected",
        502,
        result?.message || "TextBee did not accept the SMS request",
      );
    }

    return {
      smsBatchId: result.smsBatchId || null,
    };
  };

  return { sendSms };
};

const { sendSms } = createTextBeeClient();

module.exports = {
  TEXTBEE_SEND_URL,
  TextBeeError,
  createTextBeeClient,
  sendSms,
};
