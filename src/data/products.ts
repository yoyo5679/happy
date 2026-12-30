// 상품 데이터: 1년 주문서의 취급 모델과 해피케어몰 등록 상품을 대조한 추천 범위
// 가격은 쇼핑몰 급여가/월 대여가이며, 본인부담금은 부담률을 곱해 10원 미만 절사합니다.
import data from "./products.json";
import handledIds from "./primary-product-ids.json";
import { site } from "@/config/site";

export type CategoryKey =
  | "oralCleaner"
  | "wanderingSensor"
  | "portableToilet"
  | "bathChair"
  | "walker"
  | "safetyHandle"
  | "simpleToilet"
  | "antiSlipMat"
  | "antiSlipSocks"
  | "cane"
  | "pressureCushion"
  | "positioning"
  | "incontinence"
  | "pressureMattress"
  | "ramp"
  | "electricBed"
  | "bathtub"
  | "wheelchair";

export const categories: Record<CategoryKey, { label: string; emoji: string; desc: string }> = {
  oralCleaner: { label: "구강세척기", emoji: "🪥", desc: "치아·잇몸을 세척해 구강질환을 예방해요" },
  wanderingSensor: { label: "배회감지기", emoji: "📡", desc: "인지장애 어르신의 배회·실종을 미리 막아요" },
  portableToilet: { label: "이동변기", emoji: "🚽", desc: "화장실까지 가기 어려울 때 방에서 안전하게" },
  bathChair: { label: "목욕의자", emoji: "🛁", desc: "목욕할 때 자세를 잡아 주고 편안하게" },
  walker: { label: "성인용 보행기", emoji: "🦯", desc: "실내·외에서 혼자 이동할 수 있도록 보조해요" },
  safetyHandle: { label: "안전손잡이", emoji: "🤚", desc: "앉고 일어설 때 잡을 곳을 만들어 사고를 예방해요" },
  simpleToilet: { label: "간이변기", emoji: "🧴", desc: "누워 계시거나 소변 조절이 어려울 때" },
  antiSlipMat: { label: "미끄럼방지 매트", emoji: "🟫", desc: "욕실·실내 바닥 미끄럼 낙상을 예방해요" },
  antiSlipSocks: { label: "미끄럼방지 양말", emoji: "🧦", desc: "실내에서 미끄러지지 않도록" },
  cane: { label: "지팡이", emoji: "🦯", desc: "보행이 불편할 때 걸음을 보조해요" },
  pressureCushion: { label: "욕창예방 방석", emoji: "🟦", desc: "오래 앉아 계시거나 휠체어를 쓰실 때" },
  positioning: { label: "자세변환용구", emoji: "🔄", desc: "누워 계실 때 자세·위치 변환을 도와요" },
  incontinence: { label: "요실금 팬티", emoji: "🩲", desc: "요실금이 있어도 쾌적한 일상을" },
  pressureMattress: { label: "욕창예방 매트리스", emoji: "🛌", desc: "체중을 분산하고 통풍시켜 욕창을 예방해요" },
  ramp: { label: "경사로", emoji: "📐", desc: "휠체어·보행기 이동 시 문턱 단차를 없애요" },
  electricBed: { label: "전동침대", emoji: "🛏️", desc: "일어나는 동작을 보조하고 자립을 도와요" },
  bathtub: { label: "이동욕조", emoji: "🛀", desc: "방 안에서 이동 없이 간편하게 목욕" },
  wheelchair: { label: "수동휠체어", emoji: "♿", desc: "걷기 어렵거나 오래 걷기 힘들 때" },
};

type Listing = {
  /** 급여가(구입) 또는 월 대여가 */
  price: number;
  /** 쇼핑몰 상품 페이지 */
  url: string;
  soldOut: boolean;
};

// 전체 모델 페이지의 큰 묶음 (쇼핑몰처럼 4개 그룹 → 세부 품목)
export const categoryGroups: { key: string; label: string; emoji: string; items: CategoryKey[] }[] = [
  { key: "bed", label: "침상·욕창", emoji: "🛏️", items: ["electricBed", "pressureMattress", "pressureCushion", "positioning"] },
  { key: "move", label: "이동·보행", emoji: "🦯", items: ["walker", "cane", "wheelchair", "ramp"] },
  { key: "bath", label: "목욕·화장실", emoji: "🛁", items: ["bathChair", "bathtub", "portableToilet", "simpleToilet", "incontinence"] },
  { key: "safe", label: "안전·위생", emoji: "🛡️", items: ["safetyHandle", "antiSlipMat", "antiSlipSocks", "wanderingSensor", "oralCleaner"] },
];

export type Product = {
  id: string;
  /** 급여코드 (카탈로그와 일치 확인된 상품만) */
  code?: string;
  name: string;
  category: CategoryKey;
  /** 로컬(/products/…) 또는 쇼핑몰 대표 이미지 URL */
  img: string;
  rent?: Listing;
  buy?: Listing;
  /** 거래 이력은 있으나 현재 쇼핑몰 모델·가격 연결은 확인 전 */
  needsConfirmation?: boolean;
};

// 주문서의 등장 빈도 순. 합쳐진 주문 수량과 반복 대여 기록을 판매 수량으로 표시하지 않습니다.
// 구입/대여 가격·상품 URL·치수 연결용 ID는 쇼핑몰 등록 데이터를 유지합니다.
// 대장에 이력이 있어도 쇼핑몰과 연결되지 않은 상담용 모델은 노출하지 않습니다.
const handled = new Set(handledIds);
export const products = (data as Product[]).filter((p) => handled.has(p.id) && !p.needsConfirmation && !!(p.buy || p.rent));

export const hasAvailablePrice = (p: Product) => [p.rent, p.buy].some((l) => l && !l.soldOut && Number.isFinite(l.price) && l.price > 0);
export const isSoldOut = (p: Product) => !!(p.rent || p.buy) && [p.rent, p.buy].every((l) => !l || l.soldOut);

/** 운영자가 지정한 품목별 추천 범위. 카탈로그의 판매 이력과 추천 후보를 구분합니다. */
export const recommendationModels: Partial<Record<CategoryKey, string[]>> = {
  walker: ["M06090217502", "m1321"], // WAG02, 스피릿X4
};
const matchesRecommendation = (p: Product) => !recommendationModels[p.category] || recommendationModels[p.category]!.includes(p.id);
export const canRecommend = (p: Product) => handled.has(p.id) && matchesRecommendation(p) && hasAvailablePrice(p);

/** 후보 없음과 실제 품절을 구분합니다. 거래 이력만으로 현재 재고를 추정하지 않습니다. */
export function categoryAvailability(category: CategoryKey): "available" | "confirmation" | "unlisted" | "soldOut" {
  const models = products.filter((p) => p.category === category && matchesRecommendation(p));
  if (models.some(hasAvailablePrice)) return "available";
  if (!models.length) return "unlisted";
  return models.every(isSoldOut) ? "soldOut" : "confirmation";
}

export function categoryAvailabilityLabel(category: CategoryKey): string {
  return { available: "", confirmation: "가격·재고 상담", unlisted: "상품 확인", soldOut: "품절" }[categoryAvailability(category)];
}

/** 주력 카드의 표시 가격과 정렬에 같은 구입/월 대여 가격을 사용합니다. */
export function primaryListing(p: Product): Listing | undefined {
  return [p.rent, p.buy].find((l) => l && !l.soldOut && Number.isFinite(l.price) && l.price > 0);
}

/** 사진 있는 고단가 모델을 품목별 하나씩. NY(S)-II는 항상 첫 번째 후보입니다. */
export function primaryPicks(exclude: CategoryKey[] = [], limit = 6, failedImages: string[] = []): Product[] {
  const seen = new Set<CategoryKey>(exclude);
  const candidates = products.filter((p) => p.img && canRecommend(p) && !failedImages.includes(p.id)
    // 가느다란 기둥 사진은 작은 주력 카드에서 식별이 어려워 제외합니다. 전체 상품에는 유지합니다.
    && p.id !== "F18031082101");
  candidates.sort((a, b) => Number(b.id === "S03090200002") - Number(a.id === "S03090200002")
    || primaryListing(b)!.price - primaryListing(a)!.price);
  return candidates.filter((p) => {
    if (seen.has(p.category)) return false;
    seen.add(p.category);
    return true;
  }).slice(0, Math.max(0, limit));
}

/** 결과 화면에 먼저 보여줄 상품 (id). 미지정 품목은 주력상품 순서로 노출. */
export const featured: Partial<Record<CategoryKey, string[]>> = {
  walker: recommendationModels.walker,
};

export function productsFor(category: CategoryKey, limit = 3): Product[] {
  const all = products.filter((p) => p.category === category && canRecommend(p));
  const pick = featured[category] ?? [];
  const head = pick.map((id) => all.find((p) => p.id === id)).filter((p): p is Product => !!p);
  return [...head, ...all.filter((p) => !pick.includes(p.id))].slice(0, limit);
}

/** 기둥형 안전손잡이 (바닥~천장 고정, 높이 170cm 이상) — 가가온 카탈로그 2026 22~24쪽 */
const POLE_HANDLE_NAMES = ["CD-10", "CV300S", "CV300", "CV100", "ASH-201", "ASH-211", "ASH-212", "MSP-0005", "DGP-0005", "CV200"];
export function poleHandles(limit = 2): Product[] {
  return products
    .filter((p) => p.category === "safetyHandle" && POLE_HANDLE_NAMES.includes(p.name) && hasAvailablePrice(p))
    .sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || POLE_HANDLE_NAMES.indexOf(a.name) - POLE_HANDLE_NAMES.indexOf(b.name))
    .slice(0, limit);
}
export const POLE_HANDLE_URL = "https://happycaremall.com/grab-bar-pole";

export function countFor(category: CategoryKey): number {
  return products.filter((p) => p.category === category).length;
}

export function productUrl(p: Product): string {
  const l = [p.rent, p.buy].find((x) => x && !x.soldOut) ?? p.rent ?? p.buy;
  return l?.url ?? (site.kakaoUrl || `tel:${site.phone}`);
}

export const RATES = [
  { rate: 0.15, label: "일반 15%" },
  { rate: 0.09, label: "감경 9%" },
  { rate: 0.06, label: "감경 6%" },
  { rate: 0, label: "기초수급 0%" },
] as const;

/** 본인부담금: 10원 미만 절사 (쇼핑몰 표기와 동일) */
export const copay = (price: number, rate: number) => Math.floor((price * rate) / 10) * 10;

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

/** 결과 공유 문구용: "전동침대 (예: SE7030 월 본인부담 11,470원)" */
export function categorySummary(category: CategoryKey, rate: number): string {
  const label = categories[category].label;
  const p = productsFor(category, 1)[0];
  if (!p) return label;
  const l = p.rent && !p.rent.soldOut ? p.rent : p.buy ?? p.rent;
  if (!l) return label;
  if (rate === 0) return `${label} (예: ${p.name}, 본인부담 없음)`;
  return `${label} (예: ${p.name} ${l === p.rent ? "월 " : ""}본인부담 ${won(copay(l.price, rate))})`;
}
