/** LNB 옆에 펼쳐지는 패널의 공통 틀 (제목 + 닫기 버튼 + 내용) */
import type { ReactNode } from 'react';
import { CloseOutlined } from '@ant-design/icons';

type LnbPanelProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function LnbPanel({ title, onClose, children }: LnbPanelProps) {
  return (
    <aside className="lnb-panel" aria-label={title}>
      <div className="lnb-panel-header">
        <h2>{title}</h2>
        <button type="button" className="icon-button" aria-label={`${title} 닫기`} onClick={onClose}>
          <CloseOutlined />
        </button>
      </div>
      <div className="lnb-panel-body">{children}</div>
    </aside>
  );
}
