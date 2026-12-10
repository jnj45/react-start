/**
 * 공통코드 라디오 그룹 (값을 직접 받는 단순 버전 — 조회 화면용)
 * 사용 예) <CodeRadio groupCode="ITEM_TYPE" value={detail.itemType} readOnly />
 *
 * 선택지: 사용여부 Y인 코드 + (현재 값이 사용 중지된 코드라면) 그 코드도 함께 보여 준다.
 *   → 옛 데이터를 열었을 때 아무것도 선택되지 않은 것처럼 보이는 문제를 막는다.
 * readOnly: disabled는 글자가 흐려져 선택값이 잘 안 보이므로, 보통 색으로 보이되 바꿀 수 없게 한다.
 * 입력 폼(RHF)에서 쓸 때는 FormCodeSelect.tsx처럼 Controller로 감싼 Form* 버전을 만들어 쓴다.
 */
import { Radio } from 'antd';
import { useCodes } from '../api/codes';
import './form.css';

type CodeRadioProps = {
  groupCode: string;
  value?: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  id?: string;
};

export function CodeRadio({ groupCode, value, disabled, readOnly, onChange, id }: CodeRadioProps) {
  const { data: all = [] } = useCodes(groupCode); // 전체 코드 (캐시 공유)
  const options = all.filter((c) => c.useYn === 'Y' || c.code === value).map((c) => ({ value: c.code, label: c.name }));

  return (
    <Radio.Group
      id={id}
      className={readOnly ? 'code-radio-readonly' : undefined}
      aria-readonly={readOnly}
      options={options}
      // value를 부모가 정하는 "제어 컴포넌트"이므로, onChange를 무시하면 선택이 바뀌지 않는다.
      value={value}
      disabled={disabled}
      // e.target.value: 선택한 라디오의 value
      onChange={(e) => !readOnly && onChange?.(e.target.value)}
    />
  );
}
