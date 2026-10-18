const nodemailer = require("nodemailer");
const cloudinary = require("../config/cloudinary");

const getEmailLogoUrl = () =>
  `https://res.cloudinary.com/${encodeURIComponent(process.env.CLOUD_NAME)}/image/upload/f_auto,q_auto/rentbazar/email/logo`;

const buildOtpEmail = (otp, logoUrl, purpose = "verification") => {
  const isPasswordReset = purpose === "password-reset";
  const heading = isPasswordReset
    ? "Reset your password"
    : "Verify your email";
  const instruction = isPasswordReset
    ? "Enter this code to reset your password. It expires in 2 minutes."
    : "Enter this code to verify your account. It expires in 2 minutes.";
  const subject = isPasswordReset
    ? "Your RentBazar password reset code"
    : "Your RentBazar verification code";
  const codeLabel = isPasswordReset ? "Your password reset code" : "Your verification code";

  return {
    text: [
      `RentBazar ${isPasswordReset ? "password reset" : "verification"} code: ${otp}`,
      "Expires in 2 minutes. Do not share this code.",
    ].join("\n"),
    html: `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${heading}</title>
      </head>
      <body style="margin:0;padding:0;background-color:#eef8f8;font-family:Arial,Helvetica,sans-serif;color:#12375d;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef8f8;padding:32px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #dce9eb;border-radius:16px;overflow:hidden;">
                <tr>
                  <td align="center" style="padding:28px 24px 22px;border-bottom:1px solid #e8f0f1;">
                    <p style="margin:10px 0 0;font-size:23px;line-height:30px;font-weight:700;color:#12375d;">Rent<span style="color:#12b88d;">Bazar</span></p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:32px 32px 36px;">
                    <h1 style="margin:0;font-size:27px;line-height:35px;color:#12375d;">${heading}</h1>
                    <p style="margin:14px 0 24px;font-size:15px;line-height:24px;color:#617b8e;">${instruction}</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef9f5;border:1px solid #cdeee1;border-radius:12px;">
                      <tr>
                        <td align="center" style="padding:20px 12px 22px;">
                          <p style="margin:0 0 9px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#087b61;">${codeLabel}</p>
                          <p style="margin:0;font-size:34px;line-height:44px;font-weight:700;letter-spacing:9px;color:#12375d;">${otp}</p>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:18px 0 0;font-size:13px;line-height:21px;color:#71869a;">Do not share this code with anyone. If you did not request it, ignore this email.</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:18px 24px;background-color:#f7fbfb;border-top:1px solid #e8f0f1;">
                    <p style="margin:0;font-size:11px;line-height:18px;color:#8aa0ad;">RentBazar</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `,
    subject,
  };
};

const sendEmail = async ({ recipient, subject, text, html }) => {
  if (process.env.RESEND_API_KEY) {
    const from = process.env.EMAIL_FROM;
    if (!from) {
      throw new Error("EMAIL_FROM is required when RESEND_API_KEY is configured");
    }

    let response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [recipient],
          subject,
          text,
          html,
        }),
      });
    } catch (cause) {
      const error = new Error(`Resend request failed: ${cause.message}`);
      error.code = cause.cause?.code || "ERESEND_NETWORK";
      throw error;
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(
        result.message || `Resend rejected the email request (HTTP ${response.status})`,
      );
      error.code = "ERESEND";
      throw error;
    }
    return;
  }

  const email = (process.env.EMAIL_USER || process.env.email)?.trim();
  const passkey = process.env.EMAIL_APP_PASSWORD || process.env.APP_Name_Passkey;

  if (!email || !passkey) {
    throw new Error(
      "Set RESEND_API_KEY and EMAIL_FROM, or configure EMAIL_USER and EMAIL_APP_PASSWORD for Gmail SMTP",
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: email,
      pass: passkey.replace(/\s/g, ""),
    },
  });

  await transporter.sendMail({
    from: { name: "RentBazar", address: email },
    replyTo: email,
    envelope: { from: email, to: recipient },
    to: recipient,
    subject,
    headers: {
      "Auto-Submitted": "auto-generated",
      "X-Auto-Response-Suppress": "All",
    },
    text,
    html,
  });
};

const sendEmailOtp = (recipient, otp, purpose = "verification") => {
  const emailContent = buildOtpEmail(otp, getEmailLogoUrl(), purpose);
  return sendEmail({
    recipient,
    subject: emailContent.subject,
    text: emailContent.text,
    html: emailContent.html,
  });
};

const sendPasswordResetOtp = (recipient, otp) =>
  sendEmailOtp(recipient, otp, "password-reset");

module.exports = { sendEmail, sendEmailOtp, sendPasswordResetOtp, buildOtpEmail };
