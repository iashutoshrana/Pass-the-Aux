import { useState } from "react";

// Change this date whenever the Terms or Privacy Policy change in an important
// way. Everyone will then be asked to agree again.
export const CONSENT_VERSION = "2026-11-25";
const KEY = "aux-consent";

function hasAgreed() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    return !!saved && saved.version === CONSENT_VERSION;
  } catch {
    return false; // storage blocked or unreadable: ask again
  }
}

// [agreed, agree]  (remembers the answer in the browser)
export default function useConsent() {
  const [agreed, setAgreed] = useState(hasAgreed);

  const agree = () => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ version: CONSENT_VERSION, at: new Date().toISOString() })
      );
    } catch {
      /* private mode: it still works for this visit */
    }
    setAgreed(true);
  };

  return [agreed, agree];
}
