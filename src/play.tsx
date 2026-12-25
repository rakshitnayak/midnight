import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Map,
  Users,
  Folder,
  Network,
  MessagesSquare,
  Lock,
  Check,
  Search,
  ArrowLeft,
  SendHorizontal,
  BookOpen,
  Share2,
} from "lucide-react";
import type { State } from "../server/game";
import { Modal, Portrait, type Send } from "./main";
import { Bond, Cinema, Finale, StoryJournal } from "./cinema";
type Props = { s: State; send: Send };
const tabs = ["Manor", "Suspects", "Evidence", "Board", "Chat"];
const icons = [Map, Users, Folder, Network, MessagesSquare];
function Board({ s, send }: Props) {
  const [pin, setPin] = useState("");
  const groups = [
    s.guests.map((x) => x.name),
    s.motives,
    ["11:30", "11:41", "11:42", "Midnight"],
    s.objects.filter((x) => s.shared.includes(x.id)).map((x) => x.title),
  ];
  const nodes = groups.flat();
  // Anchor threads to the rendered pins as the grid reflows or text wraps.
  const board = useRef<HTMLDivElement>(null);
  const [pins, setPins] = useState<{ x: number; y: number }[]>([]);
  useLayoutEffect(() => {
    const cards = Array.from(board.current!.querySelectorAll("button"));
    const measure = () =>
      setPins(
        cards.map((card) => ({
          x: card.offsetLeft + card.offsetWidth / 2,
          y: card.offsetTop + 7,
        })),
      );
    measure();
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [nodes.length]);
  return (
    <>
      <p>
        Select two cards to tie a thread. Repeat to untie.{" "}
        {s.solo
          ? "New exhibits appear here automatically."
          : "Share exhibits to add them here."}
      </p>
      <div className="mt-4">
        <div className="board" ref={board}>
          {nodes.map((name, i) => (
            <button
              className={pin === name ? "selected" : ""}
              key={name}
              onClick={() => {
                if (pin && pin !== name)
                  send({ type: "link", a: pin, b: name });
                setPin(pin ? "" : name);
              }}
            >
              <small>
                {i < 6
                  ? "Suspect"
                  : i < 12
                    ? "Motive"
                    : i < 16
                      ? "Time"
                      : "Exhibit"}
              </small>
              {name}
            </button>
          ))}
          <svg className="threads">
            {s.links.map(([a, b]) => {
              const from = pins[nodes.indexOf(a)],
                to = pins[nodes.indexOf(b)];
              return (
                from &&
                to && (
                  <line
                    key={a + b}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                  />
                )
              );
            })}
          </svg>
        </div>
      </div>
    </>
  );
}
export function Chat({ s, send }: Props) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [s.chat]);
  return (
    <>
      <div className="log" ref={log}>
        {!s.chat.length && (
          <p>
            {s.solo
              ? "Keep your theories here as you investigate."
              : "Only your partner can read this correspondence."}
          </p>
        )}
        {s.chat.map(({ by, msg }, i) => (
          <p key={i}>
            <strong>{s.players[by].name}</strong>
            <br />
            {msg}
          </p>
        ))}
      </div>
      <form
        className="row gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          send({ type: "chat", msg: new FormData(f).get("msg") }, () =>
            f.reset(),
          );
        }}
      >
        <input
          required
          name="msg"
          maxLength={500}
          placeholder={s.solo ? "Write a case note…" : "Send a private note…"}
        />
        <button aria-label="Send">
          <SendHorizontal />
        </button>
      </form>
    </>
  );
}
function Verdict({ s, send }: Props) {
  const [proof, pick] = useState<number[]>([]);
  if (s.players[s.me].voted)
    return <p>Warrant sealed. Waiting for your partner’s verdict.</p>;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        send({
          type: "vote",
          proof,
          who: Number(f.get("who")),
          why: Number(f.get("why")),
        });
      }}
    >
      <label>
        Culprit
        <select name="who" required defaultValue="">
          <option disabled value="">
            Select a suspect
          </option>
          {s.guests.map((x, i) => (
            <option key={i} value={i}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Motive
        <select name="why" required defaultValue="">
          <option disabled value="">
            Select a motive
          </option>
          {s.motives.map((x, i) => (
            <option key={i} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <p>
        Choose two exhibits.{" "}
        {!s.solo && "Ask your partner to share any missing evidence."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {s.objects
          .filter((x) => x.body)
          .map(({ id, title }) => (
            <button
              key={id}
              type="button"
              className={"item " + (proof.includes(id) ? "selected" : "")}
              disabled={proof.length === 2 && !proof.includes(id)}
              onClick={() =>
                pick(
                  proof.includes(id)
                    ? proof.filter((x) => x !== id)
                    : [...proof, id],
                )
              }
            >
              {title}
            </button>
          ))}
      </div>
      <button disabled={proof.length !== 2} className="btn gold">
        Seal final verdict
      </button>
    </form>
  );
}
export function Investigation({
  s,
  send,
  leave,
}: Props & { leave: () => void }) {
  const [journal, openJournal] = useState(false),
    [credits, setCredits] = useState(false);
  const [watched, setWatched] = useState(() =>
    Number(sessionStorage.getItem("watched-" + s.code + "-" + s.me) || 0),
  );
  const [tab, go] = useState(0),
    [item, inspect] = useState<number>(),
    [guest, talk] = useState<number>(),
    [intro, show] = useState(!s.scene),
    [vote, sign] = useState(false),
    [read, seen] = useState(0);
  const me = s.players[s.me],
    other = s.players[1 - s.me],
    room = me.room;
  const person = guest === undefined ? null : s.guests[guest],
    obj = s.objects.find((o) => o.id === item),
    report = s.reports.find((r) => r.id === item);
  const bag = [
    ...s.reports.map((x) => ({
      ...x,
      title:
        x.id === -1 - s.me ? "Your confidential report" : "Partner’s report",
    })),
    ...s.objects.filter((x) => x.body),
  ];
  const { result: r } = s;
  const heading = "Chapter " + ["I", "II", "III", "IV", "V"][s.chapter - 1];
  useEffect(() => {
    show(!s.scene);
    openJournal(false);
    talk(undefined);
    inspect(undefined);
  }, [s.chapter]);
  useEffect(() => {
    if (tab === 4) seen(s.chat.length);
  }, [tab, s.chat.length]);
  const desk = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = desk.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  }, [tab, room]);
  const inScene = !!s.scene && (!s.scene.resolved || watched < s.chapter);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [s.chapter, inScene, !!r, credits]);
  if (r?.romance && !credits)
    return <Finale s={s} done={() => setCredits(true)} />;
  if (!r && inScene)
    return (
      <Cinema
        key={s.chapter}
        s={s}
        send={send}
        finish={() => {
          sessionStorage.setItem(
            "watched-" + s.code + "-" + s.me,
            String(s.chapter),
          );
          setWatched(s.chapter);
          go(s.chapter === 1 ? 2 : 0);
        }}
      />
    );
  if (r)
    return (
      <Modal title={r.title}>
        <div className="space-y-4">
          <div className="paper">{r.ending}</div>
          <p>{r.truth}</p>
          {r.romance && (
            <>
              <h3>{r.romance.title}</h3>
              <p>{r.romance.text}</p>
              <button className="inline" onClick={() => setCredits(false)}>
                Replay epilogue
              </button>
            </>
          )}
          <strong>Case closed • {r.minutes} min</strong>
          {r.votes.map((v, i) => (
            <p key={i}>
              {s.players[i].name} · {r.scores[i]}/100
              <br />
              {s.guests[v.who].name} · {s.motives[v.why]}
              <br />
              {v.proof
                .map((id) => s.objects.find((x) => x.id === id)?.title)
                .join(" + ")}
            </p>
          ))}
          {(r.secret || r.end) && (
            <div className="paper italic">
              {r.secret}
              <p>{r.end}</p>
            </div>
          )}
          <button className="btn gold" onClick={leave}>
            Close case
          </button>
        </div>
      </Modal>
    );
  return (
    <main className="game">
      <div className="mast">
        <button className="inline" onClick={() => show(true)}>
          <BookOpen />
          {heading} · {s.code}
        </button>
        <h3>{s.story[0]}</h3>
      </div>
      <div className="row partner">
        <div className="w-9">
          <Portrait i={other.avatar} lead />
        </div>
        <span>
          {other.name} ·{" "}
          {s.solo
            ? "Solo partner"
            : other.online
              ? s.rooms[other.room]?.name || "At the manor"
              : "Reconnecting"}
        </span>
        <span className="ml-auto">Det. {me.name}</span>
      </div>
      {s.scene && (
        <button className="journalLink" onClick={() => openJournal(true)}>
          <Bond s={s} />
          <strong>Our story　›</strong>
        </button>
      )}
      {journal && s.scene && (
        <StoryJournal s={s} close={() => openJournal(false)} />
      )}
      <nav>
        {tabs.map((t, i) => {
          const Icon = icons[i];
          return (
            <button
              key={t}
              className={i === tab ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {s.solo && i === 4 ? "Notes" : t}
              {i === 4 && s.chat.length > read ? " •" : ""}
            </button>
          );
        })}
      </nav>
      <div className="desk" ref={desk}>
        <motion.section
          className="box"
          key={tab + "-" + room}
          initial={{ opacity: 0, y: 9 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {tab === 0 &&
            (room === -1 ? (
              <div className="map">
                {s.rooms.map(({ name, open }, i) => {
                  const items = s.objects.filter((x) => x.room === i);
                  return (
                    <button
                      disabled={!open}
                      className="place"
                      key={name}
                      onClick={() => send({ type: "enter", id: i })}
                    >
                      <Scene i={i} />
                      <span>
                        {open ? (
                          items.every((x) => x.found) ? (
                            <Check />
                          ) : (
                            <Search />
                          )
                        ) : (
                          <Lock />
                        )}
                        {name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <button
                  className="inline mb-4"
                  onClick={() => send({ type: "enter", id: -1 })}
                >
                  <ArrowLeft />
                  Manor map
                </button>
                <div className="room">
                  <Scene i={room} />
                  <h2>{s.rooms[room].name}</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mt-5">
                  {s.objects
                    .filter((x) => x.room === room)
                    .map((x) => (
                      <button
                        className="item row"
                        key={x.id}
                        onClick={() => {
                          if (x.body || (x.lock && !x.found)) inspect(x.id);
                          else
                            send({ type: "inspect", id: x.id }, () =>
                              inspect(x.id),
                            );
                        }}
                      >
                        {x.body ? (
                          <Check />
                        ) : x.lock && !x.found ? (
                          <Lock />
                        ) : (
                          <Search />
                        )}
                        {x.title}
                      </button>
                    ))}
                </div>
              </>
            ))}
          {tab === 1 && (
            <div className="map">
              {s.guests.map((x, i) => (
                <button key={i} className="polaroid" onClick={() => talk(i)}>
                  <Portrait i={i} />
                  {x.name}
                  <small>
                    {x.role} · {s.ratings[i]}%
                  </small>
                  {!!x.ask.length && <b>◆</b>}
                </button>
              ))}
            </div>
          )}
          {tab === 2 && (
            <>
              <h3>Detective’s file</h3>
              <p className="mb-4">
                {s.solo
                  ? "Open a report or exhibit to read it."
                  : "Open an exhibit to read or share it."}
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {bag.map((x) => (
                  <button
                    className="paper text-left"
                    key={x.id}
                    onClick={() => inspect(x.id)}
                  >
                    <small>
                      {s.solo
                        ? "Filed"
                        : s.shared.includes(x.id)
                          ? "Shared"
                          : "Private"}
                    </small>
                    {x.title}
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 3 && <Board s={s} send={send} />}
          {tab === 4 && <Chat s={s} send={send} />}
        </motion.section>
        <aside className="box space-y-4">
          <strong>Investigation notes</strong>
          <p>{s.story[2]}</p>
          {s.objects.some((x) => x.id === 18 && !x.found) && (
            <p className="italic text-amber-200">
              Your choices left an extra lead in the garden.
            </p>
          )}
          {s.remaining.length ? (
            <>
              <strong>Outstanding</strong>
              <ul>
                {s.remaining.map((x) => (
                  <li key={x}>◇　{x}</li>
                ))}
              </ul>
            </>
          ) : (
            <button
              className="btn gold"
              onClick={() =>
                s.chapter === 5
                  ? sign(true)
                  : send({ type: "next", chapter: s.chapter })
              }
            >
              {s.chapter === 5
                ? me.voted
                  ? "Verdict sealed"
                  : "Accuse"
                : "Next chapter"}
            </button>
          )}
          <button className="inline" onClick={() => show(true)}>
            Read briefing
          </button>
        </aside>
      </div>
      {intro && (
        <Modal title={s.story[0]} close={() => show(false)}>
          <div className="space-y-5">
            <div className="paper italic">{s.story[1]}</div>
            <p>{s.story[2]}</p>
            {s.objects.some((x) => x.id === 18 && !x.found) && (
              <p className="italic text-amber-200">
                Your choices left an extra lead in the garden.
              </p>
            )}
            <button
              className="btn gold"
              onClick={() => {
                show(false);
                go(s.chapter === 1 ? 2 : 0);
              }}
            >
              {s.chapter === 1 ? "Open evidence" : "Investigate"}
            </button>
          </div>
        </Modal>
      )}
      {person && guest !== undefined && (
        <Modal title={person.name} close={() => talk(undefined)}>
          <div className="space-y-4">
            <div className="mx-auto w-24">
              <Portrait i={guest} />
            </div>
            <label>
              {person.role} · Suspicion {s.ratings[guest]}%
              <input
                type="range"
                className="accent-amber-700"
                defaultValue={s.ratings[guest]}
                onChange={(e) =>
                  send({ type: "rate", id: guest, value: +e.target.value })
                }
              />
            </label>
            {person.lines.map(([q, a], i) => (
              <div key={i}>
                <strong>{q}</strong>
                <p className="italic">{a}</p>
              </div>
            ))}
            {person.ask.map((q, i) => (
              <button
                className="item w-full"
                key={q}
                onClick={() =>
                  send({
                    type: "ask",
                    id: guest,
                    round: person.lines.length,
                    branch: i,
                  })
                }
              >
                {q}
              </button>
            ))}
            {!person.ask.length && (
              <p>
                {s.chapter === 5
                  ? "Statement complete."
                  : "No further questions for now."}
              </p>
            )}
          </div>
        </Modal>
      )}
      {(obj || report) && (
        <Modal
          title={obj?.title || "Confidential report"}
          close={() => inspect(undefined)}
        >
          {obj?.body || report ? (
            <>
              <div className="paper">{obj?.body || report?.body}</div>
              {!s.solo && (
                <button
                  className="btn gold mt-5"
                  disabled={s.shared.includes(item!)}
                  onClick={() => send({ type: "share", id: item })}
                >
                  <Share2 />
                  {s.shared.includes(item!)
                    ? "Shared with partner"
                    : "Share evidence"}
                </button>
              )}
            </>
          ) : (
            obj && (
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  send({
                    type: "inspect",
                    id: item,
                    answer: new FormData(e.currentTarget).get("answer"),
                  });
                }}
              >
                <p>{obj.lock}</p>
                <input name="answer" placeholder="Your answer" required />
                <button className="btn gold">Unlock</button>
                {obj.hint ? (
                  <p>{obj.hint}</p>
                ) : (
                  <button
                    className="inline"
                    type="button"
                    onClick={() => send({ type: "hint", id: item })}
                  >
                    Request hint (−3 points)
                  </button>
                )}
              </form>
            )
          )}
        </Modal>
      )}
      {vote && (
        <Modal title="Final accusation" close={() => sign(false)}>
          <Verdict s={s} send={send} />
        </Modal>
      )}
    </main>
  );
}
function Scene({ i }: { i: number }) {
  return (
    <div
      className="still"
      style={{
        backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
      }}
    />
  );
}
