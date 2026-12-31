import { MODE } from "./engine.js";
import { currentLanguage, formatNumber, t } from "./i18n.js";

export function shareLink(view) {
  const url = new URL(location.pathname, location.origin);
  if (view.mode === MODE.DAILY) url.searchParams.set("seed", view.seed);
  url.searchParams.set("lang", currentLanguage());
  return url.href;
}

export function shareText(view, nights) {
  const values = {
    score: formatNumber(view.score),
    nights: formatNumber(nights),
    seed: view.seed,
    link: shareLink(view),
  };
  return t(view.mode === MODE.DAILY ? "share.daily" : "share.campaign", values);
}

// Opens the system share sheet, or copies the text. Resolves to the copy key to show, if any.
export async function share(view, nights) {
  const text = shareText(view, nights);
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return null;
    } catch (error) {
      if (error.name === "AbortError") return null;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "share.copied";
  } catch {
    return "share.failed";
  }
}
