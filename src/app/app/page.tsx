import Link from "next/link";
import { androidApp, site } from "@/config/site";
import { pageMeta } from "@/lib/seo";
import { InstallApp } from "@/components/InstallApp";

export const metadata = pageMeta({
  path: "/app",
  title: "해피케어 앱 다운로드 · 복지용구·요양기관 찾기",
  description: "해피케어 안드로이드 앱을 Google Play에서 무료로 설치하세요. 복지용구 본인부담금 계산, 맞춤 용품, 예상 장기요양등급, 가까운 요양기관 찾기를 회원가입 없이 이용할 수 있습니다.",
  keywords: ["해피케어 앱", "해피케어 다운로드", "복지용구 앱", "요양기관 찾기 앱"],
});

const features = [
  ["/catalog", "복지용구·본인부담금", "상품별 구입가·월 대여료와 부담률에 따른 예상 금액을 확인해요."],
  ["/person", "어르신 맞춤 용품", "걷기·일어서기·피부·소변 상태에 맞춰 필요한 용품을 찾아요."],
  ["/budget", "예산에 맞는 세트", "사용할 예산과 필요한 품목을 고르면 금액대별 구성을 보여 드려요."],
  ["/care", "가까운 요양기관", "지역명이나 내 위치로 기관을 찾고 인력·공단 평가 등 제공되는 정보를 살펴봐요."],
  ["/grade", "예상 등급·혜택", "질문에 답해 장기요양등급 가능성을 참고해요. 실제 등급은 공단 심사로 결정돼요."],
  ["/scan", "사진으로 집 안 안전 점검", "직접 고른 사진에서 낙상 위험 요소와 도움이 되는 용품을 확인해요."],
  ["/sizelist", "크기·무게 비교", "제공되는 치수와 무게를 비교해 집 안 공간에 맞는지 확인해요."],
] as const;

const application = {
  "@context": "https://schema.org", "@type": "SoftwareApplication",
  "@id": `${site.siteUrl}/app#application`,
  name: androidApp.name, alternateName: "해피케어", url: `${site.siteUrl}/app`,
  description: "복지용구 본인부담금 계산, 맞춤 용품, 예상 장기요양등급과 가까운 요양기관 찾기를 제공하는 해피케어 무료 앱입니다.",
  operatingSystem: "Android", applicationCategory: "HealthApplication", inLanguage: "ko-KR",
  image: `${site.siteUrl}/icons/icon-512.png`, installUrl: androidApp.storeUrl,
  sameAs: [androidApp.storeUrl], offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
  publisher: { "@id": `${site.siteUrl}/#business` },
};

export default function AppPage() {
  return <article className="search-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(application) }} />
    <nav className="search-breadcrumb" aria-label="현재 위치"><Link href="/">홈</Link> / 앱 소개</nav>
    <header className="app-intro"><img src="/icons/icon-192.png" alt="해피케어 앱 아이콘" width={88} height={88}/><p className="eyebrow">해피케어 안드로이드 앱</p><h1>부모님 돌봄에 필요한 정보,<br/>휴대폰에서 편하게.</h1><p>복지용구 비용부터 가까운 요양기관까지.<br/>회원가입 없이 무료로 이용하세요.</p><a className="btn primary" href={androidApp.storeUrl}>Google Play에서 무료 설치</a><p className="muted">앱 이용은 무료이며, 복지용구 구입·대여 비용은 별도입니다.</p></header>
    <section aria-labelledby="app-features"><h2 id="app-features">앱에서 할 수 있는 일</h2><div className="search-feature-list">{features.map(([href,title,desc])=><Link className="card" href={href} key={href}><h3>{title}</h3><p>{desc}</p></Link>)}</div></section>
    <section className="card"><h2>아이폰이나 PC에서도 쓸 수 있나요?</h2><p>네. 별도 설치 없이 이 웹사이트에서 같은 기능을 이용할 수 있어요. 아이폰에서는 브라우저의 ‘홈 화면에 추가’로 바로가기를 만들 수 있습니다.</p><InstallApp/><Link href="/">웹에서 바로 이용하기</Link></section>
    <section className="card"><h2>처음 이용하신다면</h2><p><Link href="/guide/copay">복지용구 본인부담금 안내</Link>와 <Link href="/guide/care-grade">장기요양등급 신청 안내</Link>를 먼저 살펴보세요.</p><Link href="/privacy">앱·웹 개인정보처리방침</Link></section>
  </article>;
}
