/**
 * 공통코드 라디오 그룹 + RHF (입력 폼용). 선택지 규칙은 CodeRadio.tsx, RHF 연결 방식은 FormInput.tsx 참고.
 * 사용 예) <FormCodeRadio name="itemType" control={control} groupCode="ITEM_TYPE" id={`${id}-itemType`} />
 * 값이 ''이면 아무것도 선택되지 않은 상태로 보인다.
 * onValueChange: 사용자가 값을 바꾼 직후 호출 (다른 항목을 함께 바꿀 때. 예: 계약유형 → 계약기간 비우기)
 */
import { useId, type ReactNode } from 'react';
import { Form } from 'antd';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { CodeRadio } from './CodeRadio';

type FormCodeRadioProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  required?: boolean;
  groupCode: string;
  readOnly?: boolean;
  onValueChange?: (value: string) => void;
  /** 생략하면 useId로 만든다 (FormInput.tsx 참고) */
  id?: string;
};

export function FormCodeRadio<T extends FieldValues>({
  name,
  control,
  label,
  required,
  groupCode,
  readOnly,
  onValueChange,
  id: idProp,
}: FormCodeRadioProps<T>) {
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
          <CodeRadio
            id={id}
            groupCode={groupCode}
            value={field.value as string}
            readOnly={readOnly}
            onChange={(value) => {
              field.onChange(value); // 폼 값 변경 (RHF)
              onValueChange?.(value); // ?.(): 함수가 있을 때만 호출
            }}
          />
        </Form.Item>
      )}
    />
  );
}
