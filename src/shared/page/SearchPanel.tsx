/**
 * 검색조건 영역: 라벨+입력칸을 4열 격자로 배치하는 테두리 박스
 * 사용 예)
 *   <SearchPanel onSearch={onSearch}>
 *     <FormCodeSelect name="company" control={control} label="회사" groupCode="COMPANY" />
 *     <FormInput name="prName" control={control} label="구매요청명" />
 *   </SearchPanel>
 * 자식으로 넣은 입력 컴포넌트들이 왼쪽→오른쪽, 위→아래 순서로 4개씩 채워진다.
 * onSearch를 주면 입력칸에서 Enter 키를 눌렀을 때 호출된다 (보통 조회 버튼과 같은 함수).
 * actions를 주면 검색조건 영역 맨 우측에 버튼을 둔다 (팝업처럼 PageHeader가 없는 곳의 [조회] 버튼 등).
 *   예) <SearchPanel onSearch={onSearch} actions={<Button onClick={onSearch}>조회</Button>}>
 */
import type { ReactNode } from 'react';
import { Form } from 'antd';
import './page.css';

type SearchPanelProps = {
  children: ReactNode;
  onSearch?: () => void;
  /** 검색조건 영역 맨 우측에 놓을 버튼들 */
  actions?: ReactNode;
};

export function SearchPanel({ children, onSearch, actions }: SearchPanelProps) {
  return (
    // layout="horizontal": 라벨을 입력칸 왼쪽에 배치. labelCol로 라벨 너비를 고정해 줄을 맞춘다.
    // colon={false}: 라벨 뒤의 ':' 제거
    // onFinish: <form>이 제출될 때(입력칸에서 Enter) 호출. 값·검증은 RHF가 담당하므로 AntD Form은 제출 신호만 전달
    <Form className="search-panel" layout="horizontal" labelCol={{ flex: '96px' }} colon={false} onFinish={onSearch}>
      <div className="search-body">
        <div className="search-grid">{children}</div>
        {actions && <div className="search-actions">{actions}</div>}
      </div>
      {/* 입력칸이 여러 개인 form은 제출 버튼이 있어야 Enter로 제출된다 → 보이지 않는 제출 버튼 */}
      {onSearch && <button type="submit" hidden aria-hidden tabIndex={-1} />}
    </Form>
  );
}
