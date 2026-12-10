/**
 * 공통 텍스트 입력 컴포넌트: AntD Input + React Hook Form(RHF) 연결
 *
 * [왜 래퍼를 만드나]
 * - AntD Input을 RHF에 연결하려면 매번 Controller + Form.Item + 오류 표시 코드를 반복해야 한다.
 *   이를 한 컴포넌트로 묶어 업무 화면에서는 <FormInput name="..." control={control} />만 쓰게 한다.
 * - 프로젝트 규칙: 폼 입력은 shared/form의 래퍼 컴포넌트를 사용 (CLAUDE.md)
 *
 * [제네릭 컴포넌트 <T>]
 * - T는 "이 입력이 속한 폼의 값 타입"(예: LoginForm). 덕분에 name에 폼에 없는 필드명을 넣으면 컴파일 오류가 난다.
 */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { Form, Input } from 'antd';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

// props 타입 정의. `?`가 붙은 속성은 생략 가능(선택)하다.
type FormInputProps<T extends FieldValues> = {
  name: FieldPath<T>; // 폼 T에 실제로 존재하는 필드 이름만 허용
  control: Control<T>; // useForm()이 돌려준 control
  label?: ReactNode;
  /**
   * 항목명 앞 필수 표시(*). AntD Form.Item의 required는 표시만 하고 검증은 하지 않는다.
   * 실제 필수 검증은 Zod 스키마(features/<모듈>/schema.ts)에서 한다.
   */
  required?: boolean;
  placeholder?: string;
  prefix?: ReactNode; // 입력칸 앞 아이콘 등
  type?: 'text' | 'password';
  size?: 'small' | 'middle' | 'large';
  autoComplete?: string;
  autoFocus?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  className?: string;
  style?: CSSProperties;
  /**
   * 입력칸 id. 생략하면 useId로 만든다.
   * 상세 표(DetailTable)처럼 항목명을 바깥(DetailField)에 두는 경우, 바깥 label의 htmlFor와 같은 id를 넘긴다.
   */
  id?: string;
};

export function FormInput<T extends FieldValues>({
  name,
  control,
  label,
  required,
  type = 'text', // 구조 분해 기본값: type prop을 생략하면 'text'
  id: idProp,
  ...inputProps // 나머지 props(placeholder, prefix, size 등)를 하나의 객체로 모음
}: FormInputProps<T>) {
  // 컴포넌트를 변수에 담아 조건에 따라 다른 컴포넌트를 그릴 수 있다 (변수명은 대문자로 시작해야 JSX에서 사용 가능).
  const Comp = type === 'password' ? Input.Password : Input;
  // useId: 컴포넌트마다 겹치지 않는 고유 id를 만든다. 라벨(htmlFor)과 입력칸(id)을 연결해
  // 라벨 클릭 시 입력칸에 포커스가 가고, 스크린리더가 입력칸 이름을 읽을 수 있게 한다.
  // (같은 화면을 탭 여러 개로 열어도 id가 겹치지 않음)
  const autoId = useId();
  // ?? : 왼쪽 값이 null/undefined일 때만 오른쪽 값 사용 (Hook은 조건 없이 항상 호출하고 결과만 고른다)
  const id = idProp ?? autoId;
  return (
    <Controller
      name={name}
      control={control}
      // render prop: 함수를 prop으로 넘기면 Controller가 필드 상태를 인자로 주며 호출한다.
      // - field: value, onChange, onBlur, name, ref → 입력 컴포넌트에 그대로 전달
      // - fieldState.error: Zod 검증 실패 시 오류 정보 (message는 schema.ts에 쓴 문구)
      render={({ field, fieldState }) => (
        <Form.Item
          label={label}
          required={required}
          htmlFor={id}
          validateStatus={fieldState.error ? 'error' : undefined} // 빨간 테두리
          help={fieldState.error?.message} // 입력칸 아래 오류 문구
        >
          {/* {...field}: field 객체의 속성을 모두 props로 펼쳐서 전달 (value={field.value} onChange={field.onChange} ...) */}
          <Comp {...field} {...inputProps} id={id} />
        </Form.Item>
      )}
    />
  );
}
