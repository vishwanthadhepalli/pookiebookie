import { useState } from "react";
import { post } from "./api.js";
import { track } from "./track.js";

// Four original study pets, drawn by code. A pet grows with what the student learns and never
// shrinks, sulks or gets ill: a missed day costs nothing.
export const PETS = {
  owl: { name: "Hoot", kind: "owlet", body: "#8a6fd1", belly: "#efe8ff", dark: "#5e47a8" },
  cat: { name: "Miso", kind: "kitten", body: "#f0a04b", belly: "#fff0dc", dark: "#c2752a" },
  turtle: { name: "Pebble", kind: "turtle", body: "#4fbf8b", belly: "#e2f8ec", dark: "#2c8a61" },
  dragon: { name: "Ember", kind: "dragon", body: "#e8647a", belly: "#ffe6ea", dark: "#b43a52" },
};
// XP needed for each stage. One level done is enough to hatch.
const STAGES = [[0, "Egg"], [10, "Baby"], [80, "Curious"], [250, "Clever"], [600, "Wise"]];
const INK = "#1e1830";

function Extra({ kind, p }) {
  if (kind === "owl") return <><path d="M34 40 L30 20 L48 32 Z M86 40 L90 20 L72 32 Z" fill={p.dark} /></>;
  if (kind === "cat") return <><path d="M32 46 L30 18 L54 32 Z M88 46 L90 18 L66 32 Z" fill={p.body} /><path d="M36 38 L35 26 L46 33 Z M84 38 L85 26 L74 33 Z" fill={p.belly} /></>;
  if (kind === "turtle") return <ellipse cx="60" cy="80" rx="44" ry="34" fill={p.dark} />;
  return <><path d="M42 34 L38 14 L52 28 Z M78 34 L82 14 L68 28 Z" fill="#ffcf5c" /><path d="M28 74 Q6 52 10 84 Q20 76 30 88 Z M92 74 Q114 52 110 84 Q100 76 90 88 Z" fill={p.dark} /></>;
}

export function Creature({ kind, stage, happy }) {
  const p = PETS[kind];
  if (stage === 0) return (
    <svg className="creature egg" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="#1e183014" />
      <path d="M60 18 C86 18 96 62 96 80 C96 100 80 110 60 110 C40 110 24 100 24 80 C24 62 34 18 60 18 Z" fill={p.belly} stroke={p.dark} strokeWidth="3" />
      <circle cx="46" cy="52" r="7" fill={p.body} /><circle cx="74" cy="70" r="9" fill={p.body} /><circle cx="50" cy="88" r="6" fill={p.body} />
    </svg>
  );
  const size = [0, 0.78, 0.9, 1, 1][stage];
  return (
    <svg className={"creature" + (happy ? " happy" : "")} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="#1e183014" />
      <g transform={`translate(60 110) scale(${size}) translate(-60 -110)`}>
        <Extra kind={kind} p={p} />
        <ellipse cx="46" cy="106" rx="11" ry="6" fill={p.dark} /><ellipse cx="74" cy="106" rx="11" ry="6" fill={p.dark} />
        <ellipse cx="60" cy="70" rx="34" ry="38" fill={p.body} />
        <ellipse cx="60" cy="84" rx="21" ry="21" fill={p.belly} />
        {happy ? <path d="M40 58 Q47 49 54 58 M66 58 Q73 49 80 58" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          : <g className="eyes">{[47, 73].map((x) => <g key={x}><circle cx={x} cy="56" r="9" fill="#fff" /><circle cx={x} cy="57" r="5" fill={INK} /><circle cx={x + 2} cy="55" r="1.8" fill="#fff" /></g>)}</g>}
        {kind === "owl" ? <path d="M54 66 H66 L60 75 Z" fill="#ffb800" /> : <path d={happy ? "M50 68 Q60 84 70 68 Z" : "M52 70 Q60 77 68 70"} fill={happy ? INK : "none"} stroke={INK} strokeWidth="3" strokeLinecap="round" />}
        {stage >= 2 && <path d="M42 90 L60 95 L78 90 V102 L60 108 L42 102 Z M60 95 V108" fill="#fff" stroke="#c2452d" strokeWidth="2.5" strokeLinejoin="round" />}
        {stage >= 3 && <g fill="none" stroke={INK} strokeWidth="2.5"><circle cx="47" cy="56" r="12" /><circle cx="73" cy="56" r="12" /><path d="M59 56 H61" /></g>}
        {stage >= 4 && <><path d="M60 14 L90 26 L60 38 L30 26 Z" fill={INK} /><path d="M90 26 V44" stroke="#ffb800" strokeWidth="3" /></>}
      </g>
    </svg>
  );
}

function Picker({ now, onPick, onClose }) {
  return (
    <div className="pet-card">
      <strong>{now ? "Change your study pet" : "Choose your study pet"}</strong>
      <small>It grows as you learn and never gets sad when you're away.</small>
      <div className="pet-choices">
        {Object.entries(PETS).map(([id, p]) => (
          <button key={id} className={id === now ? "on" : ""} aria-pressed={id === now} onClick={() => onPick(id)}>
            <Creature kind={id} stage={2} />
            <b>{p.name}</b><small>the {p.kind}</small>
          </button>
        ))}
      </div>
      {now && <button className="link" onClick={onClose}>Keep {PETS[now].name}</button>}
    </div>
  );
}

export default function Pet({ pet, points, onPick }) {
  const [choosing, setChoosing] = useState(false);
  const [happy, setHappy] = useState(false);
  const [error, setError] = useState("");

  async function pick(id) {
    setError("");
    try {
      await post("/api/me", { pet: id }, "PUT");
      track("pet_chosen", { pet: id });
      onPick(id);
      setChoosing(false);
    } catch (e) {
      setError(e.message);
    }
  }

  if (!PETS[pet] || choosing) return (
    <>
      <Picker now={PETS[pet] ? pet : ""} onPick={pick} onClose={() => setChoosing(false)} />
      {error && <p className="status" role="alert">{error}</p>}
    </>
  );

  const stage = STAGES.findLastIndex(([need]) => points >= need);
  const ahead = STAGES[stage + 1];
  const floor = STAGES[stage][0];
  const name = PETS[pet].name;
  return (
    <div className="pet-card">
      <button className="pet-touch" aria-label={`Say hi to ${name}`}
              onClick={() => { setHappy(true); setTimeout(() => setHappy(false), 1500); }}>
        <Creature kind={pet} stage={stage} happy={happy} />
      </button>
      <strong>{name} · {STAGES[stage][1]}</strong>
      <progress max={ahead ? ahead[0] - floor : 1} value={ahead ? points - floor : 1} aria-label={`${name}'s growth`} />
      <small>{points} XP · {stage === 0 ? `Finish one level to hatch ${name}` : ahead ? `${ahead[0] - points} XP until ${name} is ${ahead[1]}` : `${name} is fully grown!`}</small>
      <button className="link" onClick={() => setChoosing(true)}>Change pet</button>
    </div>
  );
}
