import { MODE } from "./engine.js";
import { currentLanguage, formatNumber, t } from "./i18n.js";

export function shareLink(view) {
  const url = new URL(location.pathname, location.origin);
  if (view.mode === MODE.DAILY) url.searchParams.set("seed", view.seed);
  url.searchParams.set("lang", currentLanguage());
  return url.href;
}

export function shareText({ view, nights }) {
  const values = {
    score: formatNumber(view.score),
    nights: formatNumber(nights),
    seed: view.seed,
    link: shareLink(view),
  };
  return t(view.mode === MODE.DAILY ? "share.daily" : "share.campaign", values);
}

function fileName({ view }) {
  return view.mode === MODE.DAILY ? `dripula-${view.seed}.png` : `dripula-night-${view.night}.png`;
}

export function saveImage(result, png) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(png);
  link.download = fileName(result);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

// The share sheet with the picture when the device has one. Otherwise the picture is downloaded
// and the text copied. Resolves to the copy key to show, if any.
export async function share(result, png) {
  const text = shareText(result);
  const files = [new File([png], fileName(result), { type: "image/png" })];
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, text });
      return null;
    } catch (error) {
      if (error.name === "AbortError") return null;
    }
  }
  saveImage(result, png);
  try {
    await navigator.clipboard.writeText(text);
    return "share.copied";
  } catch {
    return "share.failed";
  }
}
