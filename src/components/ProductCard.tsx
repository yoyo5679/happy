"use client";

import { useState } from "react";
import { categories, copay, hasAvailablePrice, isSoldOut, productUrl, won, type Product } from "@/data/products";
import { withUtm } from "@/lib/utm";

export function ProductCard({ product, campaign, rate = 0.15 }: { product: Product; campaign: string; rate?: number }) {
  const cat = categories[product.category];
  const soldOut = isSoldOut(product);
  const needsConfirmation = !soldOut && !hasAvailablePrice(product);
  const pct = `${Math.round(rate * 100)}%`;
  const [imgOk, setImgOk] = useState(!!product.img);
  return (
    <a
      className={soldOut ? "product sold-out" : "product"}
      href={withUtm(productUrl(product), campaign, product.code ?? product.id)}
    >
      <div className="thumb">
        {imgOk ? (
          <img src={product.img} alt={product.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setImgOk(false)} />
        ) : (
          <span aria-hidden>{cat.emoji}</span>
        )}
      </div>
      <div className="info">
        <span className="badges">
          {product.rent && <span className="badge">대여</span>}
          {product.buy && <span className="badge">구입</span>}
          {soldOut && <span className="badge out">품절</span>}
          {needsConfirmation && <span className="badge">가격·재고 상담</span>}
        </span>
        <strong>{product.name}</strong>
        {needsConfirmation && <span className="price">현재 가격·구입·대여 가능 여부를 상담으로 확인해 주세요.</span>}
        {product.rent && (
          <span className="price">
            <span>{rate === 0 ? "본인부담 없음 (기초수급)" : `월 본인부담(${pct}) ${won(copay(product.rent.price, rate))}`}</span>
            <span className="list-price">
              월 정상가 <s>{won(product.rent.price)}</s>
            </span>
          </span>
        )}
        {product.buy && (
          <span className="price">
            <span>{rate === 0 ? "본인부담 없음 (기초수급)" : `본인부담(${pct}) ${won(copay(product.buy.price, rate))}`}</span>
            <span className="list-price">
              정상가 <s>{won(product.buy.price)}</s>
            </span>
          </span>
        )}
      </div>
      <span className="go" aria-hidden>
        →
      </span>
    </a>
  );
}
