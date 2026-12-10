/**
 * 기간 선택(From ~ To) 입력: AntD RangePicker + RHF
 * - 폼 값은 ['YYYY-MM-DD', 'YYYY-MM-DD'] 문자열 배열로 보관한다 (API 전송·Zod 검증이 쉬움).
 * - AntD DatePicker는 Day.js 객체를 사용하므로, 화면에 넘길 때와 받을 때 변환한다.
 */
import { useId, useMemo, type ReactNode } from 'react';
import { DatePicker, Form } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

const FORMAT = 'YYYY-MM-DD';

type FormDateRangeProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  /** 필수 표시(*)만 담당. 실제 필수 검증은 Zod 스키마에서 한다 (FormInput.tsx 참고) */
  required?: boolean;
};

export function FormDateRange<T extends FieldValues>({ name, control, label, required }: FormDateRangeProps<T>) {
  const id = useId(); // 라벨-입력 연결용 (FormInput.tsx 참고). 시작일 입력칸에 연결된다.
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Form.Item
          label={label}
          required={required}
          htmlFor={id}
          validateStatus={fieldState.error ? 'error' : undefined}
          help={fieldState.error?.message}
        >
          <RangeInput
            id={id}
            value={field.value as [string, string] | undefined}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        </Form.Item>
      )}
    />
  );
}

type RangeInputProps = {
  id: string;
  value: [string, string] | undefined;
  onChange: (value: [string, string]) => void;
  onBlur: () => void;
};

/**
 * 문자열 배열 ↔ Day.js 변환을 담당하는 내부 컴포넌트.
 * [useMemo] 값이 바뀔 때만 다시 계산하고, 그 외에는 이전 결과(같은 객체)를 재사용한다.
 *   RangePicker에 매 렌더링마다 "새" 배열을 넘기면 AntD는 값이 바뀐 것으로 보고 입력 상태를 초기화한다.
 *   그러면 키보드로 시작일을 입력하고 종료일을 입력하는 도중 시작일이 지워진다 → useMemo로 같은 객체를 유지.
 * (Hook은 컴포넌트 최상단에서만 호출할 수 있어서 Controller의 render 함수 안이 아니라 별도 컴포넌트로 분리)
 */
function RangeInput({ id, value, onChange, onBlur }: RangeInputProps) {
  const [from, to] = value ?? ['', ''];
  // 의존성 배열 [from, to]: 두 문자열이 바뀔 때만 다시 변환
  const pickerValue = useMemo(
    (): [Dayjs | null, Dayjs | null] => [from ? dayjs(from) : null, to ? dayjs(to) : null],
    [from, to],
  );
  return (
    <DatePicker.RangePicker
      id={id}
      style={{ width: '100%' }}
      format={FORMAT}
      value={pickerValue}
      // 사용자가 고른 Day.js 값 → 문자열로 바꿔 폼에 저장
      onChange={(dates) => onChange([dates?.[0]?.format(FORMAT) ?? '', dates?.[1]?.format(FORMAT) ?? ''])}
      onBlur={onBlur}
    />
  );
}
