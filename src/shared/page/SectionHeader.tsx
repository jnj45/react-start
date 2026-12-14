/**
 * 그리드 위의 소제목 줄: [제목 총 N건]                  [오른쪽 버튼들]
 * 사용 예) <SectionHeader title="등록현황" count={rows.length} extra={<ExcelDownloadButton gridRef={gridRef} gridName="등록현황" />} />
 *   - extra에 버튼을 여러 개 넣으면 간격을 두고 가로로 나란히 놓인다 (<>...</> 로 묶어서 전달)
 */
import type { ReactNode } from 'react';
import './page.css';

type SectionHeaderProps = {
  title: string;
  count?: number;
  extra?: ReactNode;
};

export function SectionHeader({ title, count, extra }: SectionHeaderProps) {
  return (
    <div className="section-header">
      <h3 className="section-title">
        {title}
        {/* count가 0일 수도 있으므로 `count &&`가 아니라 undefined인지로 판단 (0 && ... 은 화면에 0을 출력함) */}
        {count !== undefined && <span className="section-count">총 {count.toLocaleString()}건</span>}
      </h3>
      {extra && <div className="section-extra">{extra}</div>}
    </div>
  );
}
