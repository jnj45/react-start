/**
 * 공통코드 드롭다운: 코드그룹을 지정하면 옵션을 API로 조회해 AntD Select로 보여준다.
 * 새로 선택하는 용도이므로 사용여부 Y인 코드만 보여준다. (그리드 표시용 전체 코드는 StdGrid의 codeGroup 참고)
 * 단, 현재 값이 사용 중지된 코드면(옛 데이터 조회) 그 코드도 함께 보여 준다 (CodeSelect.tsx와 같은 규칙).
 * 사용 예) <FormCodeSelect name="prStatus" control={control} label="구매요청상태" groupCode="PR_STATUS" allOption />
 * RHF 연결 방식은 FormInput.tsx 참고.
 */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { Form, Select } from 'antd';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useCodes } from '../api/codes';

type FormCodeSelectProps<T extends FieldValues> = {
  name: FieldPath<T>;
  control: Control<T>;
  label?: ReactNode;
  /** 필수 표시(*)만 담당. 검증은 Zod 스키마에서 (FormInput.tsx 참고) */
  required?: boolean;
  groupCode: string;
  /** true이면 맨 위에 '전체'(값: '') 옵션을 추가 (검색조건용) */
  allOption?: boolean;
  /** 선택 불가 (예: 등록 팝업의 회사처럼 정해진 값을 보여만 줄 때) */
  disabled?: boolean;
  style?: CSSProperties;
  /** 입력칸 id. 생략하면 useId로 만든다 (FormInput.tsx 참고) */
  id?: string;
};

export function FormCodeSelect<T extends FieldValues>({
  name,
  control,
  label,
  required,
  groupCode,
  allOption,
  disabled,
  style,
  id: idProp,
}: FormCodeSelectProps<T>) {
  // 전체 코드를 조회한 뒤 화면에서 사용여부로 거른다. `data = []`: 조회 전(undefined)에는 빈 배열 사용
  const { data = [], isLoading } = useCodes(groupCode);
  const autoId = useId(); // 라벨-입력 연결용 (FormInput.tsx 참고)
  const id = idProp ?? autoId;

  // 배열.filter → .map: 사용 중인 코드(+현재 값)만 남기고 Select 옵션 형식({ value, label })으로 바꾼다
  const optionsFor = (value: unknown) => [
    ...(allOption ? [{ value: '', label: '전체' }] : []),
    ...data.filter((c) => c.useYn === 'Y' || c.code === value).map((c) => ({ value: c.code, label: c.name })),
  ];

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
          <Select
            {...field}
            id={id}
            options={optionsFor(field.value)}
            loading={isLoading}
            disabled={disabled}
            style={style}
          />
        </Form.Item>
      )}
    />
  );
}
