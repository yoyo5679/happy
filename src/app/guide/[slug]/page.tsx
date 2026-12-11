import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { searchGuides } from "@/data/search-guides";
import { pageMeta } from "@/lib/seo";
import { PlayStoreCard } from "@/components/PlayStoreCard";

export const dynamicParams = false;
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return searchGuides.map(g=>({slug:g.slug})); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const {slug}=await params; const g=searchGuides.find(g=>g.slug===slug);
  return g ? pageMeta({path:`/guide/${slug}`,title:g.title,description:g.description,keywords:[...g.keywords]}) : {};
}
export default async function GuidePage({params}:Props) {
  const {slug}=await params; const guide=searchGuides.find(g=>g.slug===slug);
  if(!guide)notFound();
  return <article className="search-page">
    <nav className="search-breadcrumb" aria-label="현재 위치"><Link href="/">홈</Link> / 돌봄 이용 안내</nav>
    <header><p className="eyebrow">해피케어 돌봄 이용 안내</p><h1>{guide.heading}</h1><p className="search-lead">{guide.intro}</p></header>
    <nav className="card guide-contents" aria-label="이 글의 목차"><strong>이 글에서 확인할 내용</strong><ul>{guide.sections.map((s,i)=><li key={s.title}><a href={`#section-${i+1}`}>{s.title}</a></li>)}</ul></nav>
    {guide.sections.map((s,i)=><section className="guide-section" id={`section-${i+1}`} key={s.title}><h2>{s.title}</h2><p>{s.text}</p></section>)}
    <section className="card"><h2>내 상황에 맞춰 확인하기</h2><div className="guide-actions"><Link className="btn primary" href={guide.action.href}>{guide.action.label}</Link><Link className="btn" href={guide.secondary.href}>{guide.secondary.label}</Link></div></section>
    <aside className="guide-source"><p>급여 대상·한도·신청 요건은 개인별 조건과 제도 변경에 따라 달라질 수 있습니다. 최신 기준과 본인 적용 여부는 <a href="https://www.longtermcare.or.kr/">국민건강보험공단 노인장기요양보험</a>에서 확인하세요. 공단 고객센터 <a href="tel:15771000">1577-1000</a>.</p></aside>
    <section className="card"><h2>함께 보면 좋은 안내</h2><ul className="guide-related">{searchGuides.filter(g=>g.slug!==slug).map(g=><li key={g.slug}><Link href={`/guide/${g.slug}`}>{g.heading}</Link></li>)}</ul></section>
    <PlayStoreCard/>
  </article>;
}
