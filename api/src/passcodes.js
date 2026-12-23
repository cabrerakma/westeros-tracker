import { createHash, timingSafeEqual } from "node:crypto";

const MIN_LENGTH = 8;

/** Each GM's passcode is an app setting in Azure. Delete a setting to stop that passcode working. */
const SETTINGS = { owner: "GM_PASSCODE_OWNER", backup: "GM_PASSCODE_BACKUP" };

// Hashing first gives equal lengths, so the comparison takes the same time whatever was typed.
const digest = (text) => createHash("sha256").update(text).digest();

/** Which GM this passcode belongs to ("owner" or "backup"), or null. Unset or short settings never match. */
export function findGm(passcode, settings) {
  const typed = passcode?.trim();
  if (!typed) return null;
  for (const [gm, name] of Object.entries(SETTINGS)) {
    const expected = settings[name]?.trim() ?? "";
    if (expected.length >= MIN_LENGTH && timingSafeEqual(digest(typed), digest(expected))) return gm;
  }
  return null;
}
