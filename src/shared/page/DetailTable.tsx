/**
 * 상세 화면의 "항목명 | 값" 표 (팝업 기본정보 등)
 *
 * 사용 예) 한 줄에 3쌍(columns=3). span으로 여러 칸을 차지할 수 있다.
 *   <DetailTable columns={3}>
 *     <DetailField label="회사" required>...</DetailField>
 *     <DetailField label="구매요청번호">PR2026120010</DetailField>
 *     <DetailField label="진행상태">접수</DetailField>
 *     <DetailField label="구매요청명" required span={3}>...</DetailField>
 *     <DetailField />   ← 빈 칸
 *   </DetailTable>
 *
 * [CSS Grid] 열 구성을 "항목명 폭, 값 폭"의 반복으로 만들고, 각 DetailField가 항목명 칸 1개 + 값 칸 1개를 차지한다.
 *   span이 2 이상이면 값 칸이 (span * 2 - 1)칸을 합쳐 쓴다.
 */
import type { CSSProperties, ReactNode } from 'react';
import './page.css';

type DetailTableProps = {
  /** 한 줄에 놓을 "항목명+값" 쌍의 개수 */
  columns?: number;
  /** 항목명 칸 너비(px) */
  labelWidth?: number;
  children: ReactNode;
};

export function DetailTable({ columns = 3, labelWidth = 140, children }: DetailTableProps) {
  // CSS 변수(--label-width 등)를 style로 넘기면 CSS 파일에서 var()로 쓸 수 있다.
  // TypeScript는 CSS 변수 이름을 모르므로 CSSProperties로 타입 단언
  const style = { '--detail-cols': columns, '--label-width': `${labelWidth}px` } as CSSProperties;
  return (
    <div className="detail-table" style={style}>
      {children}
    </div>
  );
}

type DetailFieldProps = {
  label?: ReactNode;
  /** 필수 항목 표시(*) */
  required?: boolean;
  /** 차지할 "항목명+값" 쌍의 개수 */
  span?: number;
  /** 항목명과 연결할 입력 요소 id (라벨을 누르면 그 입력으로 이동, 화면낭독기 연결) */
  htmlFor?: string;
  children?: ReactNode;
};

export function DetailField({ label, required, span = 1, htmlFor, children }: DetailFieldProps) {
  return (
    <>
      <div className="detail-label">
        {required && <span className="detail-required">*</span>}
        {/* 연결할 입력이 있으면 label 태그, 없으면 일반 글자 */}
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
      </div>
      <div className="detail-value" style={{ gridColumn: `span ${span * 2 - 1}` }}>
        {children}
      </div>
    </>
  );
}
