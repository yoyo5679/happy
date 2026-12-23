"use client";

import { useEffect, useState } from "react";
import { Quiz } from "@/components/Quiz";
import { CategoryGroup } from "@/components/CategoryGroup";
import { RatePicker } from "@/components/RatePicker";
import { ContactCta } from "@/components/ContactCta";
import { ShareText } from "@/components/ShareText";
import { discardLegacyGradeShare, gradeSharePayload } from "@/lib/grade-share";
import { OtherTools } from "@/components/OtherTools";
import { BudgetLink } from "@/components/BudgetLink";
import { ResultBar } from "@/components/ResultBar";
import { QuickCost } from "@/components/QuickCost";
import { ProductPicks } from "@/components/ProductPicks";
import { GradeExplain } from "@/components/GradeExplain";
import { BenefitCard } from "@/components/BenefitCard";
import { calcGrade, gradeQuestions, type GradeResult } from "@/lib/grade";

export function GradeTool() {
  const [result, setResult] = useState<GradeResult | null>(null);
  const [rate, setRate] = useState(0.15);
  const [includeGrade, setIncludeGrade] = useState(false);

  // Do not read or restore answers from legacy shared URLs.
  useEffect(() => {
    discardLegacyGradeShare();
  }, []);

  function retry() {
    setIncludeGrade(false);
    // 결과 기록에서 첫 질문 기록까지 되돌아갑니다.
    window.history.go(-gradeQuestions.length);
    window.scrollTo(0, 0);
  }

  const quiz = (
    <div hidden={!!result}>
      <div className="page-title">
        <h1>📋 등급·혜택 확인</h1>
        <p className="muted">부모님의 평소 모습을 떠올리며 골라 주세요. 예상 등급(모의 계산)과 복지용구 지원 대상인지 알려드려요.</p>
      </div>
      <Quiz
        questions={gradeQuestions}
        onComplete={(a) => {
          setIncludeGrade(false);
          setResult(calcGrade(a));
        }}
        onReturn={() => { setResult(null); setIncludeGrade(false); }}
      />
    </div>
  );

  if (!result) return <>{quiz}</>;

  const eligible = result.grade !== "신청 대상 아님" && result.grade !== "등급외 가능성";
  const share = gradeSharePayload(result.grade, includeGrade);

  return (
    <>
      {quiz}
      <section className="card result">
        <p className="eyebrow">예상 결과</p>
        <p className="grade">{result.grade}</p>
        <h1>{result.headline}</h1>
        <p>{result.detail}</p>
        {result.grade !== "신청 대상 아님" && (
          <div className="meter" aria-label={`모의 점수 ${result.score}점`}>
            <div style={{ width: `${result.score}%` }} />
            <span>모의 점수 {result.score}점</span>
          </div>
        )}
        <QuickCost categories={result.categories} rate={rate} />
      </section>

      {result.grade !== "신청 대상 아님" && <BenefitCard grade={result.grade} rate={rate} />}
      {result.grade !== "신청 대상 아님" && <GradeExplain score={result.score} breakdown={result.breakdown} />}

      {eligible && (
        <section className="card">
          <h3>✅ 다음 단계: 등급 신청하기</h3>
          <ol className="steps">
            <li>국민건강보험공단(☎ 1577-1000) 또는 가까운 지사, 홈페이지에서 장기요양인정 신청</li>
            <li>공단 직원 방문조사 (약 1시간)</li>
            <li>의사소견서 제출 → 등급판정위원회 심의 (보통 30일 이내)</li>
            <li>등급 인정 후 복지용구를 본인부담금(일반 15%)으로 대여·구매</li>
          </ol>
        </section>
      )}

      <section>
        <h2 className="section-title">이 단계에서 많이 준비하는 복지용구</h2>
        <RatePicker rate={rate} onChange={setRate} />
        {result.categories.map((c) => (
          <CategoryGroup key={c} category={c} campaign="grade_check" rate={rate} />
        ))}
      </section>

      <ProductPicks campaign="grade_check" exclude={result.categories} />
      <ContactCta campaign="grade_check" />

      <section className="card grade-share-options" aria-labelledby="grade-share-title">
        <h2 id="grade-share-title">공유할 내용 선택</h2>
        <p>공유 링크는 계산기 첫 화면으로 열립니다. 질문 응답과 본인부담률은 포함하지 않습니다.</p>
        <label><input type="checkbox" checked={includeGrade} onChange={e => setIncludeGrade(e.target.checked)} />예상 등급도 메시지에 포함하기</label>
        <p className="muted" aria-live="polite">{includeGrade ? `메시지에 포함할 내용: ${share.lines[0]}` : "기본 공유 메시지에는 예상 등급도 포함하지 않습니다."}</p>
      </section>

      <div className="actions">
        <ShareText {...share} label="📩 계산기 공유 (카톡·문자)" />
        <BudgetLink categories={result.categories} />
        <OtherTools current="/grade" />
        <button className="link" onClick={retry}>
          다시 해보기
        </button>
      </div>
      <ResultBar share={<ShareText {...share} compact label="📩 계산기 공유" />} budgetCategories={result.categories} />
    </>
  );
}
