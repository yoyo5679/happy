"use client";

import { useEffect, useState } from "react";
import { copay, primaryPicks, productUrl, won, type CategoryKey } from "@/data/products";
import { withUtm } from "@/lib/utm";

// 대장에 등장한 빈도 순서로 품목별 대표 상품을 하나씩 보여 줍니다.
export function ProductPicks({ campaign, exclude = [], count = 6 }: { campaign: string; exclude?: CategoryKey[]; count?: number }) {
  const picks = primaryPicks(exclude, count);
  // sessionStorage is only available after hydration; keep the initial links identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (picks.length === 0) return null;

  return (
    <section className="picks">
      <h3>해피케어 주력상품</h3>
      <div className="picks-row">
        {picks.map((p) => {
          const l = p.rent && !p.rent.soldOut ? p.rent : p.buy!;
          return (
            <a key={p.id} className="pick" href={mounted ? withUtm(productUrl(p), campaign, `pick_${p.code ?? p.id}`) : productUrl(p)}>
              <div className="pick-img">
                <img src={p.img} alt={p.name} loading="lazy" />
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
