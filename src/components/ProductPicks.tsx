"use client";

import { useEffect, useState } from "react";
import { copay, primaryListing, primaryPicks, productUrl, won, type CategoryKey } from "@/data/products";
import { withUtm } from "@/lib/utm";

// 사진 있는 고단가 모델 위주로 보여 주고 NY(S)-II를 앞에 둡니다.
export function ProductPicks({ campaign, exclude = [], count = 6 }: { campaign: string; exclude?: CategoryKey[]; count?: number }) {
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const picks = primaryPicks(exclude, count, failedImages);
  // sessionStorage is only available after hydration; keep the initial links identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (picks.length === 0) return null;

  return (
    <section className="picks">
      <h3>해피케어 주력상품</h3>
      <div className="picks-row">
        {picks.map((p) => {
          const l = primaryListing(p)!;
          return (
            <a key={p.id} className="pick" href={mounted ? withUtm(productUrl(p), campaign, `pick_${p.code ?? p.id}`) : productUrl(p)}>
              <div className="pick-img">
                <img src={p.img} alt={p.name} loading="lazy" onError={() => setFailedImages((ids) => ids.includes(p.id) ? ids : [...ids, p.id])} />
                {l === p.rent && <span className="badge pick-badge">대여</span>}
              </div>
              <strong>{p.name}</strong>
              <span className="pick-price">
                {l === p.rent ? "월 " : ""}
                {won(copay(l.price, 0.15))}
              </span>
              <span className="pick-list">
                정상가 <s>{won(l.price)}</s>
              </span>
            </a>
          );
        })}
      </div>
      <p className="pick-note muted">본인부담 15% 기준</p>
    </section>
  );
}
