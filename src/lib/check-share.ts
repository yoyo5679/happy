import { site } from "@/config/site";

export function checkShareUrl(): string {
  return new URL("/check", site.siteUrl).toString();
}

/** Static payload: never takes the completed checklist, results or copay as input. */
export const checkShare = {
  heading: "가정 낙상 위험 점검표",
  lines: ["집 안의 낙상 위험을 직접 점검해 보세요."],
  url: checkShareUrl,
};

/** Legacy links open a blank checklist; old copies outside the app are unchanged. */
export function discardLegacyCheckShare() {
  try {
    const url = new URL(window.location.href);
    if (url.pathname.replace(/\/+$/, "") === "/check" && (url.searchParams.has("a") || url.searchParams.has("r"))) {
      window.history.replaceState(window.history.state, "", "/check");
    }
  } catch {}
}
