import { useEffect, useState } from "react";
import { api, saveLanguage } from "./api.js";

let names; // fetched once for every screen that asks

// The language a tool works in. The choice is remembered for the other tools too.
export default function LanguagePick({ value, onChange, label = "Language", disabled }) {
  const [languages, setLanguages] = useState({});
  useEffect(() => {
    (names ||= api("/api/languages")).then(setLanguages).catch(() => { names = null; });
  }, []);
  return (
    <label className="written">{label}
      <select value={value} disabled={disabled}
              onChange={(e) => { saveLanguage(e.target.value).catch(() => {}); onChange(e.target.value); }}>
        {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}
