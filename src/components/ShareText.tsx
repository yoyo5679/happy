"use client";

import { useState } from "react";

// 휴대폰에서는 공유창(카카오톡 등)을 열고, PC에서는 문구+링크를 복사합니다.
export function ShareText({ heading, lines, url, compact, label }: { heading: string; lines: string[]; url: () => string; compact?: boolean; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const link = url();
    const text = `[해피케어] ${heading}\n\n${lines.join("\n")}\n\n👉 자세히 보기`;
    try {
      if (navigator.share) {
        await navigator.share({ title: heading, text, url: link });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return; // 사용자가 공유창을 닫음
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${link}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <button className={compact ? "rb-btn rb-share" : "btn primary"} onClick={share}>
      {compact ? (copied ? "✅ 복사됨" : label ?? "📩 카톡 보내기") : copied ? "✅ 복사됐어요. 카톡 대화창에 붙여넣어 주세요" : label ?? "📩 결과 보내기 (카톡·문자)"}
    </button>
  );
}
