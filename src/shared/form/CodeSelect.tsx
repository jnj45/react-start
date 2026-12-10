/**
 * 공통코드 콤보박스 (값을 직접 받는 단순 버전 — 조회 화면용)
 * 사용 예) <CodeSelect groupCode="COMPANY" value={detail.company} disabled />
 * 선택지 규칙은 CodeRadio.tsx와 같다 (사용여부 Y + 현재 값). 입력 폼(RHF)에서는 FormCodeSelect 사용.
 */
import { Select } from 'antd';
import type { CSSProperties } from 'react';
import { useCodes } from '../api/codes';

type CodeSelectProps = {
  groupCode: string;
  value?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  id?: string;
  style?: CSSProperties;
};

export function CodeSelect({ groupCode, value, disabled, onChange, id, style }: CodeSelectProps) {
  const { data: all = [], isLoading } = useCodes(groupCode);
  const options = all.filter((c) => c.useYn === 'Y' || c.code === value).map((c) => ({ value: c.code, label: c.name }));

  return (
    <Select
      id={id}
      options={options}
      value={value}
      disabled={disabled}
      loading={isLoading}
      onChange={onChange}
      style={style}
    />
  );
}
