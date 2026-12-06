// components/CityStateFields.js
// City box that suggests places as you type (typing "New O" suggests "New Orleans"), plus a State dropdown of all
// 50 US states (and Washington DC). Businesses outside the US tick one box and type their own region and country.
// Suggestions come from a free OpenStreetMap-based service (Photon). If it is ever unreachable, the City box simply
// keeps working as a normal text box.
import { useEffect, useRef, useState } from "react";

const US = [
  ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],
  ["DE","Delaware"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],
  ["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],
  ["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],
  ["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],
  ["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],
  ["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],
  ["DC","District of Columbia"],
];
const STATE_NAMES = US.map((s) => s[1]);
const ABBR = Object.fromEntries(US);

// Turns "GA", "ga" or "georgia" into "Georgia". Returns "" if it is not a US state.
function matchState(value) {
  const t = (value || "").trim();
  if (!t) return "";
  if (ABBR[t.toUpperCase()]) return ABBR[t.toUpperCase()];
  return STATE_NAMES.find((n) => n.toLowerCase() === t.toLowerCase()) || "";
}

const PLACE_TYPES = ["city", "town", "village", "hamlet", "municipality"];

export default function CityStateFields({ city, onCityChange, state, onStateChange, inputStyle, cityPlaceholder }) {
  const [outsideOverride, setOutsideOverride] = useState(null); // null = work it out from the saved value
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const abortRef = useRef(null);

  const isOutside = outsideOverride !== null ? outsideOverride : !!(state && state.trim() && !matchState(state));

  useEffect(() => {
    if (!open) return undefined;
    const q = (city || "").trim();
    if (q.length < 3) { setSuggestions([]); return undefined; }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctl = new AbortController();
      abortRef.current = ctl;
      try {
        let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&layer=city`;
        if (!isOutside) url += "&lat=39.8&lon=-98.6";
        const res = await fetch(url, { signal: ctl.signal });
        const data = await res.json();
        let items = (data.features || []).map((f) => f.properties || {})
          .filter((p) => p.name && p.osm_key === "place" && PLACE_TYPES.includes(p.osm_value));
        if (!isOutside) items = items.filter((p) => p.countrycode === "US");
        const seen = new Set();
        const out = [];
        items.forEach((p) => {
          const label = isOutside ? [p.name, p.state, p.country].filter(Boolean).join(", ") : [p.name, p.state].filter(Boolean).join(", ");
          if (seen.has(label)) return;
          seen.add(label);
          out.push({ label, city: p.name, state: p.state || "", country: p.country || "" });
        });
        setSuggestions(out.slice(0, 6));
      } catch (e) {
        if (e.name !== "AbortError") setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [city, open, isOutside]);

  const pick = (sug) => {
    onCityChange(sug.city);
    if (isOutside) onStateChange([sug.state, sug.country].filter(Boolean).join(", "));
    else { const st = matchState(sug.state); if (st) onStateChange(st); }
    setSuggestions([]);
    setOpen(false);
  };

  const selectStyle = { ...inputStyle, backgroundColor: "white" };

  return (
    <>
      <div style={{ position: "relative" }}>
        <input
          placeholder={cityPlaceholder || "City where you are based (e.g. Atlanta)"}
          value={city}
          autoComplete="off"
          onChange={(e) => { setOpen(true); onCityChange(e.target.value); }}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          style={inputStyle}
        />
        {open && suggestions.length > 0 && (
          <ul style={{ position: "absolute", left: 0, right: 0, top: "100%", margin: "-8px 0 0", padding: 0, listStyle: "none", backgroundColor: "white", border: "1px solid #ddd", borderRadius: 8, boxShadow: "0 4px 14px rgba(0,0,0,0.15)", zIndex: 50, overflow: "hidden" }}>
            {suggestions.map((s) => (
              <li key={s.label} onMouseDown={(e) => { e.preventDefault(); pick(s); }} onClick={() => pick(s)}
                style={{ padding: "12px 14px", fontSize: 15, borderBottom: "1px solid #f0f0f0", cursor: "pointer", color: "#222" }}>
                📍 {s.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      {isOutside ? (
        <input
          placeholder="State / province / region and country (e.g. Ontario, Canada)"
          value={state}
          onChange={(e) => onStateChange(e.target.value)}
          style={inputStyle}
        />
      ) : (
        <select value={matchState(state)} onChange={(e) => onStateChange(e.target.value)} style={selectStyle}>
          <option value="">Select your state...</option>
          {STATE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      )}

      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#555", margin: "0 0 14px", cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={isOutside}
          onChange={(e) => { setOutsideOverride(e.target.checked); onStateChange(""); setSuggestions([]); }}
        />
        My business is outside the United States
      </label>
    </>
  );
}
