import Link from "next/link";
import { androidApp } from "@/config/site";

export function PlayStoreCard() {
  return <section className="card play-store-card" aria-label="해피케어 안드로이드 앱">
    <img src="/icons/icon-192.png" alt="" width={56} height={56} />
    <div><h2>해피케어, 앱으로도 만나요</h2><p>복지용구·요양기관 찾기를 휴대폰에서 편하게</p>
      <div className="play-store-actions"><a className="btn primary" href={androidApp.storeUrl}>Google Play에서 설치</a><Link href="/app">앱 알아보기</Link></div>
    </div>
  </section>;
}
