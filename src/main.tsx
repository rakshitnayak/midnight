import { useState, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import { io } from "socket.io-client";
import {
  VolumeX,
  Volume2,
  BookOpen,
  KeyRound,
  Search,
  X,
  Clock3,
  UsersRound,
  Copy,
  Landmark,
  ArrowLeft,
  Gift,
  Check,
  Maximize,
  Minimize,
} from "lucide-react";
import "@fontsource/cinzel/latin-500.css";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/eb-garamond/latin-400-italic.css";
import "./style.css";
import type { State } from "../server/game";
import { Investigation } from "./play";
const socket = io({
  autoConnect: false,
  ...(import.meta.env.VITE_VERCEL_GAME === "1"
    ? { path: "/api/game", addTrailingSlash: false, transports: ["websocket"] }
    : {}),
});
const invite = new URLSearchParams(location.search)
  .get("invite")
  ?.toUpperCase();
const key = (code: string, seat: string) => "manor-" + code + "-" + seat;
let sound: AudioContext;
function toggleAudio(on: boolean) {
  if (!sound) {
    sound = new AudioContext();
    const buffer = sound.createBuffer(
      1,
      sound.sampleRate * 5,
      sound.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() - 0.5;
    const noise = sound.createBufferSource(),
      filter = sound.createBiquadFilter(),
      volume = sound.createGain();
    noise.buffer = buffer;
    noise.loop = true;
    filter.frequency.value = 960;
    volume.gain.value = 0.15;
    noise.connect(filter).connect(volume).connect(sound.destination);
    noise.start();
    for (const f of [55, 82.41, 110.3, 164.8, 220]) {
      const tone = sound.createOscillator(),
        gain = sound.createGain(),
        lfo = sound.createOscillator(),
        amp = sound.createGain();
      tone.frequency.value = f;
      gain.gain.value = amp.gain.value = 1.7 / f;
      lfo.frequency.value = Math.random() * 0.1 + 0.025;
      lfo.connect(amp).connect(gain.gain);
      tone.connect(gain).connect(sound.destination);
      tone.start();
      lfo.start();
    }
  }
  if (on) sound.resume();
  else sound.suspend();
}
const rain = Array.from({ length: 115 }, (_, i) => (
  <i
    key={i}
    style={{
      left: Math.random() * 115 + "%",
      animationDelay: -Math.random() * 2 + "s",
      animationDuration: 0.48 + Math.random() * 0.6 + "s",
      opacity: 0.06 + Math.random() * 0.2,
    }}
  />
));
export function Portrait({ i }: { i: number }) {
  return (
    <span
      className="portrait"
      style={{
        backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%",
      }}
    />
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close?: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") close?.();
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close]);
  return (
    <div
      className="veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close?.();
      }}
    >
      <motion.section
        role="dialog"
        aria-label={title}
        className="panel"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {close && (
          <button className="corner" aria-label="Close" onClick={close}>
            <X />
          </button>
        )}
        <div className="orn">◆</div>
        <h2>{title}</h2>
        {children}
      </motion.section>
    </div>
  );
}
function Landing({ open }: { open: (v: string) => void }) {
  return (
    <main className="landing">
      <motion.div
        className="hero"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85 }}
      >
        <h1>
          <span className="orn">The</span>Midnight
          <br />
          Mystery
        </h1>
        <p className="tag">Six suspects. Two detectives. One truth.</p>
        <div className="actions">
          <button
            className="btn gold"
            onClick={() => open("Create Investigation")}
          >
            <Search />
            Create Investigation
          </button>
          <button className="btn" onClick={() => open("Join Investigation")}>
            <KeyRound />
            Join Investigation
          </button>
          <button className="help" onClick={() => open("How to Play")}>
            <BookOpen />
            How to Play
          </button>
        </div>
      </motion.div>
      <footer>
        <UsersRound />2 Players<b>◆</b>
        <Clock3 />
        30–45 Min
      </footer>
    </main>
  );
}
function Setup({
  page,
  close,
  send,
  busy,
  inv,
}: {
  page: string;
  close: () => void;
  send: Send;
  busy: boolean;
  inv: any;
}) {
  const [avatar, pick] = useState(page.startsWith("Create") ? 1 : 2),
    [gift, setGift] = useState(false);
  const host = page.startsWith("Create");
  return (
    <Modal title={page} close={close}>
      {page === "How to Play" ? (
        <div className="space-y-4">
          <p>
            <strong>01　Pair up</strong>
            <br />
            Choose your identity and send the private link or six-letter code to
            your partner. The case starts when they join.
          </p>
          <p>
            <strong>02　Search separately</strong>
            <br />
            Read and share both private reports in Evidence. Visit rooms,
            inspect objects and compare notes in Chat. A hint costs three
            points.
          </p>
          <p>
            <strong>03　Test your theory</strong>
            <br />
            Return to suspects as chapters open. Pin shared clues to the Board
            by selecting two cards. Select the same pair again to remove a
            thread.
          </p>
          <p>
            <strong>04　Sign the warrant</strong>
            <br />
            Both detectives must independently name a culprit, motive and two
            exhibits. Verdicts are final. Time affects your score after 45
            minutes.
          </p>
          <button className="btn gold" onClick={close}>
            Understood
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send({
              type: host ? "create" : "join",
              avatar,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
          }}
        >
          {inv && (
            <div className="paper">
              Dear {inv.friend || "Detective"},
              <p>
                {inv.welcome ||
                  "A death at Blackwood Manor. I need your help before dawn."}
              </p>
              — {inv.host}
            </div>
          )}
          {!host && (
            <label>
              Room code
              <input
                name="code"
                required
                pattern="[A-Za-z2-9]{6}"
                maxLength={6}
                defaultValue={inv ? invite || "" : ""}
                placeholder="Enter 6 characters"
                className="uppercase"
              />
            </label>
          )}
          <label>
            Your detective name
            <input
              name="name"
              required
              maxLength={24}
              defaultValue={inv?.nickname}
              placeholder="Name or nickname"
            />
          </label>
          <label>Choose your portrait</label>
          <div className="flex gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-label={"Portrait " + (i + 1)}
                onClick={() => pick(i)}
                className={"flex-1 " + (avatar === i ? "selected" : "")}
              >
                <Portrait i={i} />
              </button>
            ))}
          </div>
          {host && (
            <>
              <button
                type="button"
                className="inline"
                onClick={() => setGift(!gift)}
              >
                <Gift />
                Personalize invitation {gift ? "−" : "+"}
              </button>
              {gift &&
                [
                  ["friend", "Friend’s name"],
                  ["nickname", "Partner’s detective nickname"],
                  ["welcome", "Welcome message"],
                  ["secret", "Secret dedication"],
                  ["end", "Closing message"],
                ].map(([name, label]) => (
                  <label key={name}>
                    {label}
                    <input
                      name={name}
                      maxLength={
                        name === "nickname" ? 24 : name === "friend" ? 40 : 300
                      }
                    />
                  </label>
                ))}
            </>
          )}
          <button disabled={busy} className="btn gold">
            {busy ? "Connecting…" : host ? "Create room" : "Enter the manor"}
          </button>
        </form>
      )}
    </Modal>
  );
}
export type Send = (d: Record<string, unknown>, done?: () => void) => void;
function Lobby({ s, leave }: { s: State; leave: () => void }) {
  const [copied, set] = useState(false);
  const url = (s.inviteOrigin || location.origin) + "/?invite=" + s.code;
  return (
    <Modal title="Awaiting your partner">
      <p className="text-center">
        Welcome, Detective {s.players[0].name}. Share this private room code or
        invitation.
      </p>
      <div className="code">{s.code}</div>
      <input
        readOnly
        aria-label="Invitation link"
        value={url}
        onClick={(e) => e.currentTarget.select()}
      />
      <button
        className="btn gold mt-4"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set(true);
          } catch {
            window.prompt("Copy invitation", url);
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? "Copied" : "Copy invitation"}
      </button>
      {!s.inviteOrigin &&
        ["localhost", "127.0.0.1"].includes(location.hostname) && (
          <p className="mt-4 text-sm">
            This link works on this computer. For another device, open the game
            using your host’s LAN address or deployed URL.
          </p>
        )}
      <button className="help mx-auto" onClick={leave}>
        <ArrowLeft />
        Main menu
      </button>
    </Modal>
  );
}
function App() {
  const [s, set] = useState<State>(),
    [page, open] = useState(""),
    [music, mute] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [online, connect] = useState(false),
    [inv, setInv] = useState<any>(),
    [full, expand] = useState(false);
  const send: Send = (d, done) => {
    if (!socket.connected) return warn("Connection lost. Reconnecting…");
    wait(true);
    warn("");
    socket.timeout(10000).emit("action", d, (err: any, r: any) => {
      wait(false);
      if (err || r.error) {
        warn(err ? "No reply from the manor. Try again." : r.error);
        if (
          d.type === "resume" &&
          (err || /storage unavailable|retry/i.test(r.error))
        ) {
          socket.disconnect();
          setTimeout(() => socket.connect(), 2500);
        } else if (d.type === "resume") {
          set(undefined);
          sessionStorage.removeItem("case");
          history.replaceState(null, "", "/");
        }
        return;
      }
      if (r.invitation) {
        setInv(r.invitation);
        open("An invitation");
        return;
      }
      sessionStorage.setItem("case", r.code);
      const seat =
        d.type === "create"
          ? "host"
          : d.type === "join"
            ? "guest"
            : sessionStorage.getItem("seat-" + r.code) || "legacy";
      sessionStorage.setItem("seat-" + r.code, seat);
      localStorage.setItem(key(r.code, seat), r.token);
      history.replaceState(null, "", "/?case=" + r.code + "&seat=" + seat);
      done?.();
    });
  };
  useEffect(() => {
    socket.on("state", (v: State) => {
      set(v);
      open("");
    });
    socket.on("disconnect", () => connect(false));
    socket.on("connect", () => {
      connect(true);
      const params = new URLSearchParams(location.search);
      const code =
        params.get("case") ||
        params.get("invite") ||
        sessionStorage.getItem("case");
      if (!code) return;
      // A shared invitation must never silently reopen the host's seat.
      const seat = params.has("invite")
        ? "guest"
        : params.get("seat") ||
          sessionStorage.getItem("seat-" + code) ||
          "legacy";
      const token =
        localStorage.getItem(key(code, seat)) ||
        (seat === "legacy" ? localStorage.getItem("manor-" + code) : null);
      if (token) {
        sessionStorage.setItem("seat-" + code, seat);
        send({ type: "resume", code, token });
      } else if (params.has("invite")) send({ type: "preview", code });
    });
    socket.connect();
    document.onfullscreenchange = () => expand(!!document.fullscreenElement);
  }, []);
  useEffect(() => {
    if (error) {
      const t = setTimeout(() => warn(""), 4800);
      return () => clearTimeout(t);
    }
  }, [error]);
  function leave() {
    sessionStorage.removeItem("case");
    location.assign("/");
  }
  return (
    <>
      <div className="scene">
        <div className="flash" />
        <div className="rain">{rain}</div>
      </div>
      <header className={s?.start ? "playing" : ""}>
        {!s?.start && (
          <div className="brand">
            <Landmark />
            Blackwood Manor
          </div>
        )}
        <div className="tools">
          <button
            aria-label={music ? "Mute" : "Enable sound"}
            onClick={() => {
              toggleAudio(!music);
              mute(!music);
            }}
          >
            {music ? <Volume2 /> : <VolumeX />}
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label="Toggle fullscreen"
              onClick={() =>
                full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </header>
      {s ? (
        s.start ? (
          <Investigation s={s} send={send} leave={leave} />
        ) : (
          <Lobby s={s} leave={leave} />
        )
      ) : (
        <>
          <Landing open={open} />
          {page && (
            <Setup
              page={page}
              close={() => {
                open("");
                setInv(undefined);
                history.replaceState(null, "", "/");
              }}
              send={send}
              busy={busy}
              inv={inv}
            />
          )}
        </>
      )}
      {(error || !online) && (
        <div role="alert" className="toast">
          {error || "Connecting to Blackwood Manor…"}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
