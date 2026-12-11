# 검색 노출 배포와 계정 확인

## 코드에 반영한 내용

- `/app`: 공개 Google Play 앱과 같은 이름·패키지·설치 주소, 무료 이용과 별도 상품 비용을 구분한 소개.
- `/guide/copay`, `/guide/electric-bed`, `/guide/care-grade`: 실제 설명·공단 확인 경로·관련 도구가 포함된 정적 안내 페이지. 질문에 답하거나 위치를 허용하지 않아도 본문을 읽을 수 있다.
- 홈과 전체 페이지 푸터에서 앱·Play Store로 이동. 홈에서 세 안내 페이지로 이동.
- 사이트맵에 네 페이지를 포함. 페이지별 대표 URL·제목·설명과 기존 Google/Naver 소유 확인 태그 유지.
- 앱 소개에 실제 앱의 SoftwareApplication 구조화 정보 포함. 리뷰·별점·설치 수를 만들지 않는다. 이 정보만으로 검색 결과의 앱 카드나 순위가 보장되지 않는다.

## 계정에서 남은 작업 — 이 저장소 배포만으로 완료되지 않음

현재 세션에는 Google Search Console·Play Console 계정 접근이 연결되지 않았다. 공개 소유 확인 태그가 있다는 사실만으로 소유 확인 성공, 사이트맵 제출, 색인 완료 또는 트래픽 수치를 알 수 없다.

1. [Google Search Console](https://search.google.com/search-console)에 소유 확인 코드를 발급받은 계정으로 로그인한다. URL 접두어 속성 `https://happycare.pages.dev/`를 선택한다. 확인되지 않았다면 기존 HTML 메타 태그 방식으로 확인한다.
2. 사이트맵 메뉴에서 `https://happycare.pages.dev/sitemap.xml`을 제출한다. 이미 제출했다면 상태와 마지막 수집 결과를 확인한다.
3. URL 검사에서 홈, `/app`, `/guide/copay`, `/guide/electric-bed`, `/guide/care-grade`의 공개 URL을 검사한다. 필요한 경우 ‘실제 URL 테스트’ 후 ‘색인 생성 요청’을 누른다. 사이트맵 제출·색인 요청은 즉시 색인이나 노출을 보장하지 않는다.
4. 색인 생성의 ‘페이지’에서 제외 사유를 확인하고, 실적의 노출 수·클릭 수·검색어·방문 페이지를 비교한다. 수치를 읽지 않고 유입 감소 원인을 단정하지 않는다.
5. [Play Console](https://play.google.com/console)에서 공개 등록정보의 웹사이트가 `https://happycare.pages.dev/app` 또는 사이트 홈과 연결됐는지 확인한다. 현재 공개 앱 주소는 `https://play.google.com/store/apps/details?id=com.happycaremall.app`이다. 실제 변경·저장은 계정에서 해야 한다.
6. 네이버는 별도로 [서치어드바이저](https://searchadvisor.naver.com/)에서 소유 확인과 사이트맵 수집 상태를 확인한다.

사이트·앱 소개의 교차 연결은 동일 서비스를 설명하는 정보다. Digital Asset Links 파일만으로 검색 색인이나 순위가 보장되지는 않는다. 존재하지 않는 사이트맵 ping API나 일반 페이지용 Indexing API를 사용해 제출한 것처럼 표시하지 않는다.

## 배포 검사

`npm run build`, `node scripts/check-search.cjs`, `node scripts/security/check-headers.cjs`를 실행한다. 배포 후 새 페이지·사이트맵·실제 Play Store 링크를 확인한다. 새 안내를 변경할 때는 공단의 최신 제도와 기존 계산 도구의 기준도 함께 확인한다.
