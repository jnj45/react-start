/**
 * 날짜 하나 입력: AntD DatePicker + RHF. 폼 값은 'YYYY-MM-DD' 문자열('' = 미입력).
 * 문자열 ↔ Day.js 변환과 useMemo를 쓰는 이유는 FormDateRange.tsx 참고.
 * 사용 예) <FormDate name="dueDate" control={control} id={`${id}-due`} minDate={today()} />
 * minDate: 그보다 이전 날짜는 달력에서 고를 수 없다 (화면 편의. 실제 검증은 Zod 스키마에서 한다)
 */
import { useId, useMemo, type ReactNode } from 'react';
import { DatePicker, Form } from 'antd';
import dayjs from 'dayjs';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

const FORMAT = 'YYYY-MM-DD';

type FormDateProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  required?: boolean;
  readOnly?: boolean;
  width?: number;
  /** 입력 불가 (회색). 다른 항목 값에 따라 입력을 막을 때 사용 */
  disabled?: boolean;
  /** 고를 수 있는 가장 이른 날짜 'YYYY-MM-DD' */
  minDate?: string;
  /** 화면낭독기용 이름 (바깥 항목명과 연결되지 않는 두 번째 입력칸 등) */
  ariaLabel?: string;
  /** 생략하면 useId로 만든다 (FormInput.tsx 참고) */
  id?: string;
};

export function FormDate<T extends FieldValues>({
  name,
  control,
  label,
  required,
  readOnly,
  width = 130,
  disabled,
  minDate,
  ariaLabel,
  id: idProp,
}: FormDateProps<T>) {
  const autoId = useId();
  const id = idProp ?? autoId;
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
          <DateInput
            id={id}
            value={field.value as string | undefined}
            onChange={field.onChange}
            onBlur={field.onBlur}
            readOnly={readOnly}
            disabled={disabled}
            minDate={minDate}
            width={width}
            ariaLabel={ariaLabel}
          />
        </Form.Item>
      )}
    />
  );
}

type DateInputProps = {
  id: string;
  value: string | undefined;
  onChange: (value: string) => void;
  onBlur: () => void;
  readOnly?: boolean;
  disabled?: boolean;
  minDate?: string;
  width: number;
  ariaLabel?: string;
};

/** Hook(useMemo)을 쓰기 위해 Controller의 render 함수 밖으로 분리 (FormDateRange.tsx의 RangeInput과 같은 이유) */
function DateInput({ id, value, onChange, onBlur, readOnly, disabled, minDate, width, ariaLabel }: DateInputProps) {
  const pickerValue = useMemo(() => (value ? dayjs(value) : null), [value]);
  const min = useMemo(() => (minDate ? dayjs(minDate) : undefined), [minDate]);
  return (
    <DatePicker
      id={id}
      aria-label={ariaLabel}
      style={{ width }}
      format={FORMAT}
      value={pickerValue}
      disabled={disabled}
      minDate={min} // 이보다 이전 날짜는 달력에서 흐리게 표시되고 고를 수 없다
      // 읽기전용: 달력을 열지 않고 직접 입력도 막는다 (disabled보다 글자가 선명하게 보임)
      open={readOnly ? false : undefined}
      inputReadOnly={readOnly}
      allowClear={!readOnly}
      onChange={(d) => onChange(d ? d.format(FORMAT) : '')}
      onBlur={onBlur}
    />
  );
}
