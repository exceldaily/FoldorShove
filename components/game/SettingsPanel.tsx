"use client";

import type { GameSettings } from "@/types/poker";

export function SettingsPanel({ settings, onChange, onClose, onReset }: {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onClose: () => void;
  onReset: () => void;
}) {
  const toggle = (key: keyof GameSettings) => {
    if (typeof settings[key] === "boolean") onChange({ ...settings, [key]: !settings[key] });
  };
  return (
    <div className="result-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <article className="settings-panel">
        <header><div><span className="eyebrow">Game preferences</span><h2 id="settings-title">Settings</h2></div><button className="icon-btn" onClick={onClose} aria-label="Close settings">×</button></header>
        <div className="settings-list">
          {([
            ["sound", "Sound", "Subtle table and result cues"],
            ["reducedMotion", "Reduced motion", "Disable deal and result animations"],
            ["timer", "Decision timer", "Add a 20-second decision clock"],
            ["beginnerHints", "Beginner hints", "Show hand-reading prompts"],
            ["showPotOdds", "Show pot odds", "Display required equity before acting"],
            ["fourColorDeck", "Four-color deck", "Use distinct suit colors"],
            ["confirmAllIn", "Confirm all-in", "Ask before committing the full stack"],
          ] as [keyof GameSettings, string, string][]).map(([key, title, text]) => (
            <button className="setting-row" key={key} onClick={() => toggle(key)} role="switch" aria-checked={Boolean(settings[key])}>
              <span><strong>{title}</strong><small>{text}</small></span>
              <i className={settings[key] ? "switch on" : "switch"}><b /></i>
            </button>
          ))}
          <label className="select-setting"><span><strong>Animation speed</strong><small>Control the pace of transitions</small></span>
            <select value={settings.animationSpeed} onChange={(event) => onChange({ ...settings, animationSpeed: event.target.value as GameSettings["animationSpeed"] })}>
              <option value="fast">Fast</option><option value="normal">Normal</option><option value="off">Off</option>
            </select>
          </label>
        </div>
        <footer><button className="btn danger" onClick={onReset}>Reset progress</button><button className="btn primary" onClick={onClose}>Done</button></footer>
      </article>
    </div>
  );
}
