import { useEffect, useRef, useState } from "react";
import { CalendarClock, Mic, PhoneOff, Video } from "lucide-react";
import { io } from "socket.io-client";
import {
  getMeetingInvite,
  getMeetingSocketUrl,
} from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import VerificationShell from "./VerificationShell";

const formatCountdown = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const stopMedia = (stream) => {
  stream?.getTracks().forEach((track) => track.stop());
};

const getMediaAccessError = (error) => {
  switch (error.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera or microphone permission was denied. Allow both in your browser's site settings, then try again.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found. Connect or enable both devices, then try again.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your camera or microphone is already in use by another app. Close other apps using them, then try again.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "Your camera or microphone does not support the requested settings. Check your devices and try again.";
    case "SecurityError":
      return "Camera or microphone access is disabled for this site. Enable it in your browser's site settings.";
    case "AbortError":
      return "Your camera or microphone could not start. Close other apps using them and try again.";
    default:
      return "Camera or microphone could not start. Check browser permissions, connect both devices, and close other apps using them.";
  }
};

export default function MeetingAccess() {
  const [token] = useState(
    () => new URLSearchParams(window.location.search).get("token") || "",
  );
  const [invite, setInvite] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [callState, setCallState] = useState(() =>
    token ? "loading" : "unavailable",
  );
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);

  useEffect(() => {
    if (!token) {
      notifyToast("error", "This meeting link is missing its secure access token.");
      return undefined;
    }

    let active = true;
    getMeetingInvite(token)
      .then((result) => {
        if (active) {
          setInvite(result);
          setServerTimeOffset(result.serverTime - Date.now());
          setCallState("ready");
        }
      })
      .catch(() => {
        if (active) setCallState("unavailable");
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(
    () => () => {
      socketRef.current?.disconnect();
      peerRef.current?.close();
      stopMedia(localStreamRef.current);
    },
    [],
  );

  const effectiveNow = now + serverTimeOffset;
  const scheduledAt = invite ? new Date(invite.scheduledAt).getTime() : 0;
  const expiresAt = invite ? new Date(invite.expiresAt).getTime() : 0;
  const isTimeToJoin = scheduledAt > 0 && effectiveNow >= scheduledAt;
  const hasExpired = expiresAt > 0 && effectiveNow >= expiresAt;
  const remainingTime = scheduledAt - effectiveNow;

  const startCall = async () => {
    if (!window.isSecureContext) {
      notifyToast(
        "error",
        "Camera and microphone access requires a secure HTTPS connection. Open the meeting link over HTTPS.",
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      notifyToast(
        "error",
        "Camera and microphone access is unavailable. Use a supported browser over HTTPS.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const socket = io(getMeetingSocketUrl(), {
        auth: { token },
        autoConnect: false,
      });
      socketRef.current = socket;
      setCallState("connecting");

      const createPeerConnection = () => {
        if (peerRef.current) return peerRef.current;

        const peer = new RTCPeerConnection({
          iceServers: invite.iceServers,
        });
        localStreamRef.current
          .getTracks()
          .forEach((track) => peer.addTrack(track, localStreamRef.current));
        peer.ontrack = (event) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
          setCallState("connected");
        };
        peer.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit("ice-candidate", event.candidate);
          }
        };
        peer.onconnectionstatechange = () => {
          if (peer.connectionState === "connected") {
            setCallState("connected");
          } else if (peer.connectionState === "disconnected") {
            setCallState("waiting");
          } else if (peer.connectionState === "failed") {
            setCallState("waiting");
            notifyToast(
              "error",
              "Call connection failed. Check your network and TURN server configuration.",
            );
          }
        };
        peerRef.current = peer;
        return peer;
      };

      const sendOffer = async () => {
        const peer = createPeerConnection();
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit("offer", peer.localDescription);
      };

      socket.on("meeting-ready", ({ shouldInitiate, participantConnected }) => {
        setCallState(participantConnected ? "connecting" : "waiting");
        if (shouldInitiate) {
          sendOffer().catch(() =>
            notifyToast("error", "Could not start the video call."),
          );
        }
      });

      socket.on("participant-joined", () => setCallState("connecting"));

      socket.on("offer", async (offer) => {
        try {
          const peer = createPeerConnection();
          await peer.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit("answer", peer.localDescription);
          for (const candidate of pendingCandidatesRef.current) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingCandidatesRef.current = [];
        } catch {
          notifyToast("error", "Could not establish the video call.");
        }
      });

      socket.on("answer", async (answer) => {
        try {
          const peer = createPeerConnection();
          await peer.setRemoteDescription(new RTCSessionDescription(answer));
          for (const candidate of pendingCandidatesRef.current) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingCandidatesRef.current = [];
        } catch {
          notifyToast("error", "Could not establish the video call.");
        }
      });

      socket.on("ice-candidate", async (candidate) => {
        try {
          const peer = createPeerConnection();
          if (peer.remoteDescription) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          } else {
            pendingCandidatesRef.current.push(candidate);
          }
        } catch {
          notifyToast("error", "Could not connect the call network.");
        }
      });

      socket.on("meeting-ended", () => {
        peerRef.current?.close();
        peerRef.current = null;
        stopMedia(localStreamRef.current);
        localStreamRef.current = null;
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        setCallState("ended");
        notifyToast("success", "The meeting has ended.");
      });

      socket.on("meeting-error", (error) => {
        notifyToast("error", error.message || "Unable to end the meeting.");
        if (error.message?.includes("already connected")) {
          setCallState("ready");
          peerRef.current?.close();
          peerRef.current = null;
          stopMedia(localStreamRef.current);
          localStreamRef.current = null;
          if (localVideoRef.current) localVideoRef.current.srcObject = null;
        } else {
          setCallState("connected");
        }
      });

      socket.on("connect_error", (error) => {
        stopMedia(localStreamRef.current);
        localStreamRef.current = null;
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
        setCallState("ready");
        notifyToast("error", error.message || "Could not join this meeting.");
      });
      socket.connect();
    } catch (error) {
      stopMedia(localStreamRef.current);
      localStreamRef.current = null;
      setCallState("ready");
      notifyToast(
        "error",
        getMediaAccessError(error),
      );
    }
  };

  const endMeeting = () => {
    setCallState("ending");
    socketRef.current?.emit("end-meeting");
  };

  const isInCall = ["connecting", "waiting", "connected", "ending"].includes(
    callState,
  );

  return (
    <VerificationShell
      step={5}
      eyebrow="Verification meeting"
      title="Join your verification call"
      description="The secure meeting opens at the scheduled time. Keep your original ID card ready."
    >
      {invite && (
        <p className="mb-5 flex items-center gap-2 rounded-lg bg-[#f4f8fb] p-3 text-sm font-semibold text-[#52718a]">
          <CalendarClock size={18} className="shrink-0 text-[#0B3D91]" />
          {new Intl.DateTimeFormat("en-PK", {
            dateStyle: "full",
            timeStyle: "short",
            timeZone: "Asia/Karachi",
          }).format(new Date(invite.scheduledAt))}
          {" Pakistan time"}
          <span className="ml-auto capitalize">{invite.role}</span>
        </p>
      )}

      {invite && !invite.turnConfigured && (
        <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
          TURN relay is not configured. The call may not connect on restrictive
          networks; deploy coturn and set TURN_URLS and TURN_SECRET.
        </p>
      )}

      {isInCall ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-[#0A1F5C]">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded bg-black/50 px-2 py-1 text-xs text-white">
                You
              </span>
            </div>
            <div className="relative aspect-video overflow-hidden rounded-xl bg-[#0A1F5C]">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded bg-black/50 px-2 py-1 text-xs text-white">
                {callState === "waiting" ? "Waiting for the other participant..." : "Admin / User"}
              </span>
            </div>
          </div>
          <p role="status" className="text-center text-sm text-[#64748B]">
            {callState === "waiting"
              ? "You are in the meeting. The other participant has not joined yet."
              : callState === "ending"
                ? "Ending meeting..."
                : callState === "connected"
                  ? "Video call connected."
                  : "Connecting video and audio..."}
          </p>
          <div className="flex items-center justify-center gap-3 text-xs text-[#71809A]">
            <Video size={15} /> Camera on <Mic size={15} /> Microphone on
          </div>
          <button
            type="button"
            onClick={endMeeting}
            disabled={callState === "ending"}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-red-600 font-bold text-white disabled:opacity-60"
          >
            <PhoneOff size={18} /> End meeting
          </button>
        </div>
      ) : callState === "loading" ? (
        <p role="status" className="text-center text-sm text-[#64748B]">
          Loading secure meeting...
        </p>
      ) : callState === "unavailable" || callState === "ended" ? (
        <p role="status" className="rounded-xl border border-[#E6EBF3] bg-[#F3F5F9] p-5 text-center text-sm text-[#64748B]">
          {callState === "ended"
            ? "This meeting has ended."
            : "This meeting link is invalid or no longer available."}
        </p>
      ) : invite && hasExpired ? (
        <p role="status" className="rounded-xl border border-[#E6EBF3] bg-[#F3F5F9] p-5 text-center text-sm text-[#64748B]">
          This meeting link has expired. Please contact RentBazar support to
          schedule another meeting.
        </p>
      ) : invite && !isTimeToJoin ? (
        <div className="rounded-xl border border-[#E6EBF3] bg-[#F7F9FD] p-6 text-center">
          <CalendarClock className="mx-auto text-[#0B3D91]" size={34} />
          <h3 className="mt-3 text-lg font-bold text-[#0A1F5C]">
            Meeting starts in
          </h3>
          <p className="mt-2 font-mono text-3xl font-extrabold text-[#0B3D91]">
            {formatCountdown(remainingTime)}
          </p>
          <p className="mt-3 text-sm text-[#64748B]">
            Your meeting has not started yet. Please join at the scheduled time.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={startCall}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110"
        >
          <Video size={18} /> Join verification meeting
        </button>
      )}
    </VerificationShell>
  );
}
