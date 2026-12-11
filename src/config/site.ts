// ✏️ 매장 정보
export const site = {
  name: "해피케어복지용구",
  /** 쇼핑몰 메인 주소 */
  storeUrl: "https://happycaremall.com/index",
  /** 상담 전화번호 (tel: 링크로 사용) */
  phone: "070-8657-2141",
  /** 카카오톡 채널 채팅 링크 (없으면 빈 문자열) */
  kakaoUrl: "https://pf.kakao.com/_inqxmn",
  /** 배포 주소 (공유/OG 태그용) */
  siteUrl: "https://happycare.pages.dev",
  /**
   * 검색엔진 사이트 소유 확인 코드 (공개 값이라 비밀 아님)
   * - 구글 서치 콘솔: URL 접두어 → HTML 태그 → content="..." 안의 값
   * - 네이버 서치어드바이저: 사이트 등록 → HTML 태그 → content="..." 안의 값
   */
  verification: {
    google: "uWfx0ELWRhfZdgNax2_xF1GDEQxkSK3jEgfbFzeze-8",
    naver: "1b7f72c8a31b0651854b13bedbd55e25d4b656cb",
  },
};

/** 공개된 Google Play 등록정보. 웹·앱 소개·검색용 정보가 같은 주소를 사용합니다. */
export const androidApp = {
  name: "해피케어 - 복지용구·요양기관 찾기",
  packageId: "com.happycaremall.app",
  storeUrl: "https://play.google.com/store/apps/details?id=com.happycaremall.app",
};

// ✏️ 사업자 정보 — 푸터·개인정보처리방침·동의서에 표시
export const business = {
  /** 상호 (사업자등록증 기준) */
  company: "해피케어",
  ceo: "임영희",
  bizNo: "871-78-00468",
  /** 의료기기판매(임대)업 신고번호 */
  medicalNo: "제1772호",
  /** 통신판매업 신고번호 */
  mailOrderNo: "제 2024-서울은평-1169호",
  address: "서울특별시 은평구 통일로 83길 7, 1층 왼쪽호(갈현동)",
  email: "ifogme@naver.com",
  /** 개인정보 보호책임자 */
  privacyOfficer: "임영희 (대표)",
  /** 개인정보 문의 연락처 */
  privacyContact: "070-8657-2141 · ifogme@naver.com",
  /** 방침 시행일 */
  policyDate: "2026-11-01",
};
