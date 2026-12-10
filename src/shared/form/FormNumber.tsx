/**
 * 숫자(금액·수량) 입력: AntD InputNumber + RHF. 천 단위 구분기호(,)로 표시한다.
 * 폼 값은 number. 칸을 비우면 null이 들어가므로 필수 여부는 Zod 스키마에서 검증한다.
 * 사용 예) <FormNumber name="budget" control={control} id={`${id}-budget`} min={0} />
 */
import { useId, type ReactNode } from 'react';
import { Form, InputNumber } from 'antd';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

type FormNumberProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  required?: boolean;
  readOnly?: boolean;
  min?: number;
  width?: number;
  /** 생략하면 useId로 만든다 (FormInput.tsx 참고) */
  id?: string;
};

/** 1234567 → '1,234,567' */
const withComma = (v: string | number | undefined) => (v === undefined || v === '' ? '' : Number(v).toLocaleString());
/** '1,234,567' → '1234567' (입력한 글자에서 쉼표 제거) */
const withoutComma = (v: string | undefined) => (v ?? '').replace(/,/g, '');

export function FormNumber<T extends FieldValues>({
  name,
  control,
  label,
  required,
  readOnly,
  min,
  width = 180,
  id: idProp,
}: FormNumberProps<T>) {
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
          {/* <InputNumber<number>>: 제네릭 컴포넌트에 값 타입을 직접 지정 */}
          <InputNumber<number>
            {...field}
            id={id}
            style={{ width }}
            min={min}
            readOnly={readOnly}
            controls={false} // 오른쪽 ▲▼ 버튼 숨김 (금액이 실수로 바뀌는 것 방지)
            // formatter: 화면에 보여 줄 글자, parser: 입력한 글자 → 숫자
            formatter={withComma}
            parser={(v) => Number(withoutComma(v))}
          />
        </Form.Item>
      )}
    />
  );
}
