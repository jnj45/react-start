/**
 * 여러 줄 입력 + RHF. maxBytes를 주면 아래에 "사용 Byte / 최대 Byte"를 표시한다.
 * 바이트 계산은 shared/utils/text.ts의 byteLength (한글 1자 = 3Byte). 실제 길이 검증은 Zod 스키마에서 한다.
 * 사용 예) <FormTextArea name="remark" control={control} id={`${id}-remark`} rows={4} maxBytes={1000} />
 */
import { useId, type ReactNode } from 'react';
import { Form, Input } from 'antd';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { byteLength } from '../utils/text';
import './form.css';

type FormTextAreaProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  required?: boolean;
  readOnly?: boolean;
  rows?: number;
  placeholder?: string;
  maxBytes?: number;
  /** 생략하면 useId로 만든다 (FormInput.tsx 참고) */
  id?: string;
};

export function FormTextArea<T extends FieldValues>({
  name,
  control,
  label,
  required,
  readOnly,
  rows = 4,
  placeholder,
  maxBytes,
  id: idProp,
}: FormTextAreaProps<T>) {
  const autoId = useId();
  const id = idProp ?? autoId;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const bytes = byteLength((field.value as string | undefined) ?? '');
        return (
          <Form.Item
            label={label}
            required={required}
            htmlFor={id}
            validateStatus={fieldState.error ? 'error' : undefined}
            help={fieldState.error?.message}
          >
            <Input.TextArea {...field} id={id} rows={rows} readOnly={readOnly} placeholder={placeholder} />
            {maxBytes !== undefined && (
              // 최대치를 넘으면 빨간 글자 (조건에 따라 className을 붙임)
              <div className={`form-byte-count${bytes > maxBytes ? ' is-over' : ''}`}>
                {bytes.toLocaleString()} / {maxBytes.toLocaleString()} Byte
              </div>
            )}
          </Form.Item>
        );
      }}
    />
  );
}
