import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { categories, products, type CategoryKey } from "@/data/products";
import { limits, rateTargets } from "@/data/limits";
import { AudienceTabs } from "@/components/AudienceTabs";
import { tools } from "@/config/tools";

export const metadata: Metadata = pageMeta({
  path: "/partner",
  title: "방문요양·재가기관 복지용구 도우미 (내구연한·급여한도)",
  description: "방문요양·주야간보호 기관 선생님을 위한 복지용구 도우미. 수급자 맞춤 추천, 낙상 위험 점검표, 품목별 내구연한·급여 한도와 구입·대여 구분을 한곳에서 확인하세요.",
  keywords: ["복지용구 내구연한", "복지용구 급여한도", "복지용구 품목 고시", "재가장기요양기관", "방문요양기관", "사회복지사", "요양보호사"],
  ogTitle: "방문요양기관 선생님용 복지용구 도우미",
});


function supply(c: CategoryKey) {
  const list = products.filter((p) => p.category === c);
  const rent = list.some((p) => p.rent);
  const buy = list.some((p) => p.buy);
  return list.length === 0 ? "-" : rent && buy ? "대여·구입" : rent ? "대여" : "구입";
}

export default function Partner() {
  return (
    <>
      <AudienceTabs current="agency" />
      <section className="hero">
        <p className="eyebrow">방문요양기관 선생님을 위한</p>
        <h1>복지용구 도우미</h1>
        <p className="muted">수급자 가정에서 바로 쓰는 추천·점검 도구와, 자주 찾는 한도 정보를 모았어요. 낙상 점검표 링크를 보내면 보호자가 자기 휴대폰에서 직접 점검할 수 있어요.</p>
        <Link href="/check" className="hero-banner">
          <span>
            <strong>첫 방문이라면</strong>
            <br />
            13개 항목 가정 낙상 위험 점검표로 시작하세요
          </span>
          <span aria-hidden>→</span>
        </Link>
        <Link href="/budget" className="hero-banner">
          <span>
            <strong>보호자가 &ldquo;얼마 들어요?&rdquo; 물으면</strong>
            <br />
            예산으로 세트 짜기로 금액대별 구성을 보여 주세요
          </span>
          <span aria-hidden>→</span>
        </Link>
      </section>

      <div className="tools">
        {tools.map((t) => (
          <Link key={t.href} href={t.href} className="tool card">
            <span className="tool-icon" aria-hidden>
              {t.emoji}
            </span>
            <span className="tool-body">
              <h2>{t.title}</h2>
              <p className="muted">{t.desc}</p>
            </span>
            <span className="tool-go" aria-hidden>
              →
            </span>
          </Link>
        ))}
      </div>

      <section className="card">
        <h3>📌 꼭 알아두실 기본</h3>
        <ul className="facts">
          <li>
            복지용구 급여는 수급자 <strong>1인당 연 160만원</strong> 한도 (구입+대여 합산, 유효기간 개시일부터 1년)
          </li>
          <li>재가급여 수급자(1~5등급, 인지지원등급)만 이용 가능 · 시설 입소자 제외</li>
          <li>한도를 넘는 금액은 전액 본인 부담</li>
        </ul>
        <table className="tbl">
          <thead>
            <tr>
              <th>본인부담률</th>
              <th>대상</th>
            </tr>
          </thead>
          <tbody>
            {rateTargets.map((r) => (
              <tr key={r.rate}>
                <td className="num">{r.rate}</td>
                <td>{r.who}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>📋 품목별 내구연한 · 급여한도</h3>
        <p className="muted small">내구연한 안에는 같은 품목을 다시 받을 수 없어요(성인용 보행기 2개, 경사로 실내용 6개, 배회감지기 태그형 2개까지). 내구연한이 &lsquo;없음&rsquo;인 소모성 품목은 1년 동안 급여한도 수량까지 받을 수 있어요.</p>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>품목</th>
                <th>내구연한</th>
                <th>급여한도</th>
                <th>쇼핑몰</th>
              </tr>
            </thead>
            <tbody>
              {limits.map((l) => {
                const s = supply(l.category);
                return (
                  <tr key={l.category}>
                    <td>
                      {s === "-" ? (
                        l.label ?? categories[l.category].label
                      ) : (
                        <Link href={`/catalog?c=${l.category}`}>{l.label ?? categories[l.category].label}</Link>
                      )}
                    </td>
                    <td>{l.durability}</td>
                    <td>{l.qty}</td>
                    <td className="muted">{s}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small">
          보건복지부 「복지용구 급여범위 및 급여기준 등에 관한 고시」 별표2 기준이며, 고시 개정에 따라 달라질 수 있어요. 내구연한이 없는 품목의 수량은 연 한도액
          적용기간(1년) 기준이에요. 수급자별 잔여 한도는 공단(☎ 1577-1000)에서 확인할 수 있어요.
        </p>
      </section>

      <section className="card cta">
        <h3>수급자 상담이 필요하면 연락 주세요</h3>
        <p className="muted">제품 선택부터 배송·설치까지 {site.name}가 도와드려요.</p>
        <div className="cta-buttons">
          <a className="btn primary" href={`tel:${site.phone.replace(/-/g, "")}`}>
            📞 {site.phone}
          </a>
          {site.kakaoUrl && (
            <a className="btn kakao" href={site.kakaoUrl} target="_blank" rel="noopener">
              💬 카카오톡 상담
            </a>
          )}
        </div>
      </section>
    </>
  );
}
