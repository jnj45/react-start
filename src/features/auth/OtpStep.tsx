/**
 * 로그인 2단계: 구글 OTP 인증 (LoginPage 카드 안에 표시)
 *
 * - 미등록 사용자(OTP_SETUP_REQUIRED): QR 코드 → Google Authenticator 앱으로 스캔 → 앱의 6자리 입력 → 등록+로그인
 * - 등록 사용자(OTP_REQUIRED): 앱의 6자리 입력 → 로그인
 * - 6자리를 모두 입력하면 자동으로 인증을 요청한다 ([인증] 버튼도 가능)
 * - 틀리면 입력칸을 비우고 다시 입력. 5회 초과·5분 경과(서버 410)면 onRestart로 처음 화면으로 돌아간다.
 *
 * [Input.OTP] AntD의 인증번호 입력 컴포넌트. 칸이 length개로 나뉘고 한 칸에 한 글자씩 입력된다.
 *   onInput: 한 글자 입력할 때마다(배열) / onChange: 모든 칸이 채워졌을 때(문자열)
 * [QRCode] AntD의 QR 코드 컴포넌트. value 문자열을 QR 이미지로 그린다.
 */
import { Alert, Button, Checkbox, Form, Input, QRCode, Typography } from 'antd';
import { isAxiosError } from 'axios';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getErrorMessage } from '../../shared/api/client';
import { useVerifyOtpMutation } from './api';
import { OtpSchema, type OtpForm } from './schema';
import type { AuthSuccess, OtpChallenge } from './types';

type OtpStepProps = {
  challenge: OtpChallenge;
  userId: string;
  /** 인증 성공 → 로그인 완료 처리 */
  onVerified: (res: AuthSuccess) => void;
  /** 처음(아이디·비밀번호)으로 돌아가기. message가 있으면 그 화면에 안내 문구 표시 */
  onRestart: (message?: string) => void;
};

/** 'ABCDEFGH...' → 'ABCD EFGH ...' (앱에 직접 입력할 때 읽기 쉽게 4자씩 띄움) */
const groupBy4 = (s: string) => s.replace(/(.{4})/g, '$1 ').trim();

export function OtpStep({ challenge, userId, onVerified, onRestart }: OtpStepProps) {
  const verifyMutation = useVerifyOtpMutation();
  const { control, handleSubmit, setValue, setFocus } = useForm<OtpForm>({
    resolver: zodResolver(OtpSchema),
    defaultValues: { code: '', rememberDevice: false },
  });

  const submit = handleSubmit(({ code, rememberDevice }) => {
    if (verifyMutation.isPending) return; // 자동 제출과 버튼 클릭이 겹치는 경우 중복 요청 방지
    verifyMutation.mutate(
      { otpToken: challenge.otpToken, code, rememberDevice },
      {
        onSuccess: onVerified,
        onError: (error) => {
          // 410: 인증 절차 만료(시간 초과·5회 실패) → 처음부터 다시
          if (isAxiosError(error) && error.response?.status === 410) {
            onRestart(getErrorMessage(error));
            return;
          }
          // 틀린 번호: 칸을 비우고 첫 칸에 커서 (setFocus는 Controller의 field.ref로 연결된 입력에 포커스)
          setValue('code', '');
          setFocus('code');
        },
      },
    );
  });

  const isSetup = challenge.status === 'OTP_SETUP_REQUIRED';

  return (
    <>
      <div className="login-header">
        <Typography.Title level={4} style={{ margin: 0 }}>
          {isSetup ? '구글 OTP 등록' : '구글 OTP 인증'}
        </Typography.Title>
        <Typography.Text type="secondary">
          {isSetup
            ? `${userId} 계정은 2차 인증이 필요합니다. 아래 순서로 OTP 앱에 등록하세요.`
            : 'Google Authenticator 앱에 표시된 6자리 인증번호를 입력하세요.'}
        </Typography.Text>
      </div>

      {/* challenge.status로 좁혀진 경우에만 setup 필드에 접근할 수 있다 (types.ts의 구별된 유니온) */}
      {challenge.status === 'OTP_SETUP_REQUIRED' && (
        <div className="otp-setup">
          <ol className="otp-setup-steps">
            <li>휴대폰에 Google Authenticator 앱을 설치합니다.</li>
            <li>앱에서 [+] → [QR 코드 스캔]으로 아래 QR 코드를 스캔합니다.</li>
            <li>앱에 추가된 EC-PRO 항목의 6자리 숫자를 입력합니다.</li>
          </ol>
          <Typography.Text type="warning" className="otp-setup-note">
            앱에 EC-PRO 항목이 이미 있다면 삭제하고 다시 스캔하세요. 예전 항목의 번호는 맞지 않습니다.
          </Typography.Text>
          <QRCode value={challenge.setup.otpauthUrl} size={176} className="otp-qr" bordered={false} />
          <div className="otp-secret">
            <Typography.Text type="secondary">
              QR 스캔이 안 되면 앱에서 [설정 키 입력]으로 아래 키를 입력하세요.
            </Typography.Text>
            {/* copyable: 옆에 복사 아이콘이 생기고, 누르면 copyable.text가 클립보드에 복사된다 */}
            <Typography.Text code copyable={{ text: challenge.setup.secret }} className="otp-secret-key">
              {groupBy4(challenge.setup.secret)}
            </Typography.Text>
          </div>
        </div>
      )}

      {verifyMutation.isError && (
        <Alert type="error" showIcon title={getErrorMessage(verifyMutation.error)} style={{ marginBottom: 12 }} />
      )}

      <Form layout="vertical" component="form" onFinish={() => submit()}>
        <Controller
          name="code"
          control={control}
          render={({ field, fieldState }) => (
            <Form.Item
              label="인증번호"
              validateStatus={fieldState.error ? 'error' : undefined}
              help={fieldState.error?.message}
            >
              <Input.OTP
                ref={field.ref}
                length={6}
                size="large"
                aria-label="OTP 인증번호 6자리"
                autoComplete="one-time-code" // 휴대폰 자동완성(문자 인증번호 등) 힌트
                autoFocus
                value={field.value}
                // 숫자 외 문자는 입력되지 않게 걸러낸다
                formatter={(v) => v.replace(/\D/g, '')}
                // 한 글자씩 입력될 때마다 폼 값을 맞춰 둔다 (틀렸을 때 setValue('')로 비울 수 있도록)
                onInput={(chars) => field.onChange(chars.join(''))}
                // 6칸이 모두 채워지면 자동 제출
                onChange={(v) => {
                  field.onChange(v);
                  void submit();
                }}
              />
            </Form.Item>
          )}
        />
        <Controller
          name="rememberDevice"
          control={control}
          render={({ field: { value, onChange, ...rest } }) => (
            <Form.Item>
              <Checkbox {...rest} checked={value} onChange={(e) => onChange(e.target.checked)}>
                이 브라우저에서 30일간 OTP 인증 생략
              </Checkbox>
            </Form.Item>
          )}
        />
        <Button type="primary" htmlType="submit" size="large" block loading={verifyMutation.isPending}>
          {isSetup ? '등록하고 로그인' : '인증'}
        </Button>
        <Button type="link" block onClick={() => onRestart()} style={{ marginTop: 8 }}>
          처음으로
        </Button>
      </Form>
    </>
  );
}
