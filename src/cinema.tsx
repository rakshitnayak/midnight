import { useState } from "react";
import { motion } from "framer-motion";
import {
  Heart,
  Feather,
  ArrowRight,
  MessagesSquare,
  Check,
  ChevronLeft,
  History,
} from "lucide-react";
import type { State } from "../server/game";
import { Modal, Portrait, type Send } from "./main";
import { Chat } from "./play";
type Props = { s: State; send: Send };
const roman = ["I", "II", "III", "IV", "V"];
export function Bond({ s }: { s: State }) {
  const scene = s.scene!;
  return (
    <span className="bond" aria-label={"Trust " + scene.trust + " of 5"}>
      Trust{" "}
      {roman.map((r, i) => (
        <Heart key={r} fill={i < scene.trust ? "currentColor" : "none"} />
      ))}
    </span>
  );
}
function Cast({ s }: { s: State }) {
  return (
    <div className="cast">
      {s.players.map((p, i) => (
        <div key={i}>
          <Portrait i={p.avatar} lead />
          <span>{p.name}</span>
        </div>
      ))}
      <Heart />
    </div>
  );
}
export function StoryJournal({ s, close }: { s: State; close: () => void }) {
  return (
    <Modal title="Our story" close={close}>
      <div className="space-y-5">
        <Cast s={s} />
        <Bond s={s} />
        {s.scene!.history.length === 0 && (
          <p>Complete a scene together to add it here.</p>
        )}
        {s.scene!.history.map((h) => (
          <article className="space-y-2" key={h.chapter}>
            <div
              className="journalArt"
              style={{ backgroundImage: "url(/act" + h.chapter + ".jpg)" }}
            />
            <h3>
              {roman[h.chapter - 1]} · {h.title}
            </h3>
            {h.lines.map((l, i) => (
              <p key={i}>
                <strong>{s.players[i].name}</strong> {l}
              </p>
            ))}
            <p className="italic">{h.outcome}</p>
            {h.trust && <strong>Trust grew</strong>}
          </article>
        ))}
      </div>
    </Modal>
  );
}
export function Cinema({ s, send, finish }: Props & { finish: () => void }) {
  const scene = s.scene!,
    partner = s.players[1 - s.me];
  const [step, setStep] = useState(scene.choice === null ? 0 : 4),
    [chat, open] = useState(false),
    [read, seen] = useState(s.chat.length);
  const current = scene.history[s.chapter - 1];
  const stage = scene.choice === null ? Math.min(step, 3) : Math.max(4, step);
  const end = stage === 5;
  return (
    <div className="cinema">
      <div
        className="film"
        style={{ backgroundImage: "url(/act" + s.chapter + ".jpg)" }}
      />
      <div className="cinemaTop">
        <span className="eyebrow">
          Chapter {roman[s.chapter - 1]}　·　{scene.location}
        </span>
        <h2>{scene.title}</h2>
      </div>
      <div className="script">
        <div className="cineRow">
          <Bond s={s} />
          <button
            className="inline"
            onClick={() => {
              open(true);
              seen(s.chat.length);
            }}
          >
            <MessagesSquare />
            {s.solo ? "Notes" : partner.online ? "Chat" : "Partner offline"}
            {s.chat.length > read ? " •" : ""}
          </button>
        </div>
        <motion.div
          className="line"
          key={stage + String(scene.resolved)}
          initial={{ opacity: 0.15, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
        >
          {stage < 3 ? (
            <>
              <div className="speaker">
                {stage === 1 ? (
                  <>
                    <Portrait i={partner.avatar} lead />
                    <strong>{partner.name}</strong>
                  </>
                ) : (
                  <>
                    <Feather />
                    <strong>
                      {stage === 0 ? "Blackwood Manor" : scene.location}
                    </strong>
                  </>
                )}
              </div>
              <p className={stage === 1 ? "spoken" : ""}>
                {scene.lines[stage]}
              </p>
              <div className="cineRow">
                {stage > 0 ? (
                  <button className="inline" onClick={() => setStep(stage - 1)}>
                    <ChevronLeft />
                    Back
                  </button>
                ) : (
                  <span />
                )}
                <button
                  className="inline continue"
                  onClick={() => setStep(stage + 1)}
                >
                  {stage === 2 ? "Make a choice" : "Continue"}
                  <ArrowRight />
                </button>
              </div>
            </>
          ) : stage === 3 ? (
            <>
              <strong>{s.players[s.me].name} · Your choice</strong>
              <p>{scene.prompt}</p>
              <div className="replies">
                {scene.choices.map((choice, i) => (
                  <button
                    key={choice}
                    onClick={() =>
                      send({ type: "choose", chapter: s.chapter, choice: i })
                    }
                  >
                    <span>{roman[i]}</span>
                    {choice}
                  </button>
                ))}
              </div>
              <div className="cineRow">
                <button className="inline" onClick={() => setStep(2)}>
                  <ChevronLeft />
                  Back
                </button>
                <small>
                  {s.solo
                    ? "Your choice shapes the story"
                    : scene.ready
                      ? "Your partner has decided"
                      : "Revealed once you both choose"}
                </small>
              </div>
            </>
          ) : end ? (
            <>
              <strong>{s.story[0]}</strong>
              <p>{s.story[1]}</p>
              <p className="objective">{s.story[2]}</p>
              {s.chapter === 1 && (
                <p>
                  Start with the gold button under “Next step”. It will guide
                  you through the case.
                </p>
              )}
              <button className="btn gold" onClick={finish}>
                {s.chapter === 1 ? "Open evidence" : "Investigate"}
                <ArrowRight />
              </button>
            </>
          ) : current ? (
            <>
              <div className="exchange">
                {current.lines.map((l, i) => (
                  <div key={i}>
                    <Portrait i={s.players[i].avatar} lead />
                    <div>
                      <strong>{s.players[i].name}</strong>
                      <p>{l}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="consequence">{current.outcome}</p>
              <div className="cineRow">
                <span className="inline">
                  {current.trust ? (
                    <>
                      <Heart fill="currentColor" />
                      Trust grew
                    </>
                  ) : (
                    <>
                      <History />
                      Story changed
                    </>
                  )}
                </span>
                <button className="inline continue" onClick={() => setStep(5)}>
                  Continue
                  <ArrowRight />
                </button>
              </div>
            </>
          ) : (
            <>
              <strong className="inline">
                <Check />
                Choice sealed
              </strong>
              <p className="spoken">{scene.choices[scene.choice!]}</p>
              <p className="objective">
                Waiting for {partner.name} to decide. You can chat while you
                wait.
              </p>
            </>
          )}
        </motion.div>
      </div>
      {chat && (
        <Modal
          title="Private notes"
          close={() => {
            open(false);
            seen(s.chat.length);
          }}
        >
          <Chat s={s} send={send} />
        </Modal>
      )}
    </div>
  );
}
export function Finale({ s, done }: { s: State; done: () => void }) {
  const r = s.result!,
    love = r.romance!;
  const [step, set] = useState(0);
  return (
    <div className="cinema finale">
      <div
        className="film"
        style={{ backgroundImage: step ? "url(/dawn.jpg)" : "url(/act5.jpg)" }}
      />
      <div className="cinemaTop">
        <span className="eyebrow">
          Epilogue　·　{step ? "The station" : "Blackwood Manor"}
        </span>
        <h2>{step ? love.title : r.title}</h2>
      </div>
      <div className="script">
        <motion.div
          className="line"
          key={step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {step ? (
            <>
              <Cast s={s} />
              <p>{love.text}</p>
              <p className="objective">{love.inquiry}</p>
            </>
          ) : (
            <>
              <strong>
                {s.solo ? "Warrant sealed" : "Both warrants sealed"}
              </strong>
              <p>{r.ending}</p>
              {love.twist && <p className="objective">{love.twist}</p>}
            </>
          )}
          <button className="btn gold" onClick={() => (step ? done() : set(1))}>
            {step ? "Open case results" : "Our ending"}
            <ArrowRight />
          </button>
        </motion.div>
      </div>
    </div>
  );
}
