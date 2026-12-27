import { useState } from "react";
import { post } from "./api.js";
import { track } from "./track.js";

// Five study pets, drawn by code. A pet grows with what the student learns. After a day without
// learning it looks sad, but never shrinks: one bit of learning cheers it up.
export const PETS = {
  dog: { name: "Biscuit", kind: "puppy", body: "#c98a4b", belly: "#fbead3", dark: "#8d5a2b" },
  cat: { name: "Miso", kind: "kitten", body: "#f0a04b", belly: "#fff0dc", dark: "#c2752a" },
  cow: { name: "Butter", kind: "calf", body: "#fbf7f0", belly: "#fbf7f0", dark: "#4a3b45" },
  horse: { name: "Comet", kind: "foal", body: "#a8643c", belly: "#ecd0b4", dark: "#4f2c1c" },
  parrot: { name: "Kiwi", kind: "parrot", body: "#2fb96a", belly: "#d9f5c8", dark: "#178a4a" },
};
// XP needed for each stage. One level done is enough to hatch.
const STAGES = [[0, "Egg"], [10, "Baby"], [80, "Curious"], [250, "Clever"], [600, "Wise"]];
const INK = "#1e1830";

// What sits behind the body: ears, horns, mane, crest and wings.
function Behind({ kind, p }) {
  if (kind === "cat") return <><path d="M32 46 L30 18 L54 32 Z M88 46 L90 18 L66 32 Z" fill={p.body} /><path d="M36 38 L35 26 L46 33 Z M84 38 L85 26 L74 33 Z" fill="#ffb3a7" /></>;
  if (kind === "cow") return <><path d="M40 36 Q28 28 34 14 Q40 28 50 30 Z M80 36 Q92 28 86 14 Q80 28 70 30 Z" fill="#e8c88a" /><ellipse cx="24" cy="48" rx="14" ry="8" fill={p.dark} transform="rotate(-20 24 48)" /><ellipse cx="96" cy="48" rx="14" ry="8" fill={p.dark} transform="rotate(20 96 48)" /></>;
  if (kind === "horse") return <><path d="M36 44 L34 10 L52 32 Z M84 44 L86 10 L68 32 Z" fill={p.body} /><path d="M60 24 Q98 26 98 74 Q90 66 88 58 Q92 80 80 90 Q88 50 60 36 Z" fill={p.dark} /></>;
  if (kind === "parrot") return <><path d="M54 36 Q44 14 56 8 Q56 20 62 26 Q62 10 74 10 Q68 20 68 36 Z" fill="#e8463c" /><path d="M30 62 Q8 80 22 100 Q32 92 34 84 Z M90 62 Q112 80 98 100 Q88 92 86 84 Z" fill="#2b7fd6" /></>;
  return null;
}

// What goes on top of the body: floppy ears, patches, muzzles and the mouth.
function Face({ kind, p, happy, sad }) {
  const mouth = (y) => <path d={happy ? `M52 ${y} Q60 ${y + 13} 68 ${y} Z` : sad ? `M53 ${y + 7} Q60 ${y} 67 ${y + 7}` : `M53 ${y + 1} Q60 ${y + 7} 67 ${y + 1}`}
                             fill={happy ? "#e8646a" : "none"} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />;
  if (kind === "parrot") return <path d="M50 66 Q60 58 70 66 Q70 80 60 84 Q62 74 50 66 Z" fill="#ffb800" stroke="#c68f00" strokeWidth="1.5" />;
  if (kind === "cow") return <><path d="M80 44 Q96 56 90 76 Q76 68 80 44 Z M34 86 Q44 80 46 96 Q38 100 34 86 Z" fill={p.dark} /><ellipse cx="60" cy="76" rx="22" ry="14" fill="#ffb9b3" /><circle cx="52" cy="73" r="2.5" fill={p.dark} /><circle cx="68" cy="73" r="2.5" fill={p.dark} />{mouth(79)}</>;
  if (kind === "horse") return <><path d="M54 32 Q60 26 68 34 L62 48 Z" fill={p.dark} /><ellipse cx="60" cy="78" rx="18" ry="15" fill={p.belly} /><circle cx="53" cy="74" r="2.5" fill={p.dark} /><circle cx="67" cy="74" r="2.5" fill={p.dark} />{mouth(80)}</>;
  if (kind === "dog") return <><ellipse cx="28" cy="58" rx="11" ry="24" fill={p.dark} transform="rotate(18 28 58)" /><ellipse cx="92" cy="58" rx="11" ry="24" fill={p.dark} transform="rotate(-18 92 58)" /><ellipse cx="60" cy="72" rx="15" ry="11" fill={p.belly} /><ellipse cx="60" cy="67" rx="6" ry="4.5" fill={INK} />{mouth(73)}</>;
  return <><path d="M56 67 H64 L60 72 Z" fill="#e8646a" /><path d="M42 70 L24 66 M42 75 L25 78 M78 70 L96 66 M78 75 L95 78" stroke={p.dark} strokeWidth="1.8" strokeLinecap="round" />{mouth(74)}</>;
}

export function Creature({ kind, stage, happy, sad }) {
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
    <svg className={"creature" + (happy ? " happy" : sad ? " sad" : "")} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="#1e183014" />
      <g transform={`translate(60 110) scale(${size}) translate(-60 -110)`}>
        <Behind kind={kind} p={p} />
        <ellipse cx="46" cy="106" rx="11" ry="6" fill={p.dark} /><ellipse cx="74" cy="106" rx="11" ry="6" fill={p.dark} />
        <ellipse cx="60" cy="70" rx="34" ry="38" fill={p.body} stroke={kind === "cow" ? "#d9cfc2" : "none"} strokeWidth="2" />
        {kind !== "cow" && <ellipse cx="60" cy="86" rx="21" ry="20" fill={p.belly} />}
        <Face kind={kind} p={p} happy={happy} sad={sad && !happy} />
        {happy ? <path d="M40 58 Q47 49 54 58 M66 58 Q73 49 80 58" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          : <g className="eyes">{[47, 73].map((x) => <g key={x}><circle cx={x} cy="56" r="9" fill="#fff" stroke="#d9cfc2" strokeWidth={kind === "cow" ? 1.5 : 0} /><circle cx={x} cy="57" r="5" fill={INK} /><circle cx={x + 2} cy="55" r="1.8" fill="#fff" /></g>)}</g>}
        {sad && !happy && <>
          <path d="M37 47 L54 40 M83 47 L66 40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path className="tear" d="M80 65 q6 9 0 11 q-6 -2 0 -11 Z" fill="#4aa8ff" />
        </>}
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
      <small>It grows as you learn, and misses you when you stay away.</small>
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

// Sad once a whole day has gone by with no learning. A brand new student has nothing to miss.
const missed = (activity) => activity.length > 0 &&
  Math.max(...activity) * 1000 < new Date().setHours(0, 0, 0, 0) - 24 * 60 * 60 * 1000;

export default function Pet({ pet, points, activity, onPick }) {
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
  const sad = stage > 0 && missed(activity);
  return (
    <div className="pet-card">
      <button className="pet-touch" aria-label={`Say hi to ${name}`}
              onClick={() => { setHappy(true); setTimeout(() => setHappy(false), 1500); }}>
        <Creature kind={pet} stage={stage} happy={happy} sad={sad} />
      </button>
      <strong>{name} · {STAGES[stage][1]}</strong>
      {sad && <p className="pet-missed" role="status">{name} missed you. Learn one thing to cheer {name} up.</p>}
      <progress max={ahead ? ahead[0] - floor : 1} value={ahead ? points - floor : 1} aria-label={`${name}'s growth`} />
      <small>{points} XP · {stage === 0 ? `Finish one level to hatch ${name}` : ahead ? `${ahead[0] - points} XP until ${name} is ${ahead[1]}` : `${name} is fully grown!`}</small>
      <button className="link" onClick={() => setChoosing(true)}>Change pet</button>
    </div>
  );
}
