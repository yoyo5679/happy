import { site } from "@/config/site";
import type { GradeResult } from "./grade";

/** Always the public calculator entry point; never inherit answers, rate or fragments. */
export function gradeShareUrl(): string {
  return new URL("/grade", site.siteUrl).toString();
}

/** Accept only the grade. Answers, scores, recommendations and rates cannot enter this payload. */
export function gradeSharePayload(grade: GradeResult["grade"], includeGrade: boolean) {
  return {
    heading: "장기요양등급 모의 계산 안내",
    lines: includeGrade
      ? [`예상 등급: ${grade} (모의 계산 · 참고용)`]
      : ["해피케어에서 예상 장기요양등급과 혜택을 확인해 보세요."],
    url: gradeShareUrl,
  };
}

/** Old links no longer restore a result. This cannot erase copies already sent elsewhere. */
export function discardLegacyGradeShare() {
  try {
    const url = new URL(window.location.href);
    if (url.pathname.replace(/\/+$/, "") === "/grade" && (url.searchParams.has("a") || url.searchParams.has("r"))) {
      window.history.replaceState(window.history.state, "", "/grade");
    }
  } catch {}
}
