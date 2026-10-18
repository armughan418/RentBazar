# RentBazar backend

## Email delivery on Render

Render Free blocks outbound SMTP, which prevents the Gmail SMTP fallback from
sending OTP emails. For a Render Free service, configure Resend's HTTPS API:

1. Create a Resend API key and verify the sender domain with Resend.
2. In the Render service's **Environment** settings, add:
   - `RESEND_API_KEY`: the Resend API key.
   - `EMAIL_FROM`: a sender on the verified domain, such as
     `RentBazar <no-reply@your-verified-domain.com>`.
3. Save the settings and redeploy the backend.

When `RESEND_API_KEY` is set, both account-verification and password-reset OTPs
use Resend. Otherwise, the backend uses Gmail SMTP with `EMAIL_USER` and
`EMAIL_APP_PASSWORD` (or the legacy `email` and `APP_Name_Passkey` variables).
Gmail SMTP can be used locally or on a host that permits outbound SMTP.

## Self-hosted video meetings

The backend handles Socket.IO signaling and WebRTC sends call media directly
between the user and admin when possible. For networks that block direct
connections, deploy a coturn server on a VPS that supports UDP. Render web
services cannot host the TURN relay because it requires UDP ports.

The frontend must be served over HTTPS (localhost is allowed for development)
for browsers to grant camera and microphone access. Participants must also
allow both devices in their browser's site permissions and close other apps
that are using them.

Add these Render backend environment variables after deploying coturn:

- `TURN_URLS`: comma-separated relay URLs, for example
  `turn:turn.your-domain.com:3478?transport=udp,turns:turn.your-domain.com:5349?transport=tcp`.
- `TURN_SECRET`: the same long random secret configured as coturn's
  `static-auth-secret` with `use-auth-secret`.
- `STUN_URLS` (optional): comma-separated STUN URLs. The default uses Google's
  public STUN endpoint for address discovery; set this to your own coturn STUN
  endpoint to avoid that dependency.
- `FRONTEND_URLS`: include the deployed frontend origin so meeting links point
  to the website.
- `FRONTEND_URL` (optional): the canonical frontend origin; takes priority
  over `FRONTEND_URLS` when generating meeting links.

The user flow schedules a meeting through `POST /api/users/verification-appointment`.
An authenticated admin can schedule one for an email-verified user through
`POST /api/admin/meetings/:userId` with `{ "scheduledAt": "<ISO-8601 UTC>" }`.
Both routes send the user and active admins their own access links.

The signaling server currently keeps active participant state in memory, so run
one backend instance. Either participant can end the meeting, which invalidates
both invite links.
