"use client";
import { Settings2 } from "lucide-react";
import { useRef } from "react";

export function Preferences() {
  const dialog = useRef<HTMLDialogElement>(null);
  function save(key: string, value: string) {
    document.documentElement.dataset[key] = value;
    try {
      localStorage.setItem("aura-" + key, value);
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  return (
    <>
      <button
        className="settings meta-button meta-button--ghost"
        aria-label="Appearance"
        aria-haspopup="dialog"
        onClick={() => {
          const panel = dialog.current!;
          for (const control of panel.querySelectorAll("select")) {
            control.value =
              document.documentElement.dataset[control.name] ||
              control.options[0].value;
          }
          panel.showModal();
        }}
      >
        <Settings2 aria-hidden="true" />
      </button>
      <dialog ref={dialog} aria-labelledby="display-title" className="dialog-surface">
        <form method="dialog">
          <h2 id="display-title">Appearance</h2>
          <label className="meta-label">
            Theme
            <select
              className="meta-select"
              name="theme"
              onChange={(e) => save("theme", e.target.value)}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="contrast">High contrast</option>
            </select>
          </label>
          <label className="meta-label">
            Glass
            <select
              className="meta-select"
              name="glass"
              onChange={(e) => save("glass", e.target.value)}
            >
              <option value="regular">Regular</option>
              <option value="clear">Clear</option>
              <option value="tinted">Tinted</option>
            </select>
          </label>
          <button className="meta-button meta-button--primary">Done</button>
        </form>
      </dialog>
    </>
  );
}
