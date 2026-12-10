/**
 * 로그인 화면
 *
 * [Hook 규칙] — 프로젝트 전체에서 이 설명을 참조한다
 * - Hook: useState, useNavigate, useForm처럼 "use"로 시작하는 함수. 컴포넌트에 상태·기능을 연결한다.
 * - 규칙 1) 컴포넌트 함수(또는 커스텀 Hook)의 "최상단"에서만 호출한다.
 *   if문, 반복문, 이벤트 함수 안에서 호출하면 안 된다. (React는 호출 "순서"로 Hook을 구분하기 때문)
 * - 규칙 2) 그래서 아래처럼 Hook을 모두 먼저 호출한 뒤에 `if (...) return` 같은 조기 반환을 둔다.
 *
 * [렌더링]
 * - 상태(state)·props·스토어 값이 바뀌면 React가 컴포넌트 함수를 "다시 실행"해 화면을 갱신한다(리렌더링).
 *   그래서 함수 본문의 일반 변수는 렌더링마다 새로 계산된다.
 *
 * [폼 처리 흐름] React Hook Form(RHF) + Zod
 *   입력 → RHF가 값 보관 → 로그인 클릭 → Zod 스키마(schema.ts)로 검증
 *   → 실패: 각 입력칸 아래 메시지 / 성공: onSubmit 실행 → 로그인 API 호출(api.ts)
 *
 * [2단계 로그인 — 구글 OTP] (흐름은 types.ts 상단 참고)
 *   1단계 아이디·비밀번호 → 서버 응답이 OTP 요청이면 challenge state에 담고 2단계(OtpStep.tsx)를 그린다.
 *   OTP를 쓰지 않는 사용자나 "30일간 생략"한 브라우저는 1단계에서 바로 로그인 완료.
 */
import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, Typography } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { FormInput } from '../../shared/form/FormInput';
import { getErrorMessage } from '../../shared/api/client';
import { useAuthStore } from './authStore';
import { useLoginMutation } from './api';
import { OtpStep } from './OtpStep';
import { readTrustedDevice, writeTrustedDevice } from './trustedDevice';
// `type LoginForm`: 같은 import 문에서 타입만 골라 가져올 때 앞에 type을 붙인다.
import { LoginSchema, type LoginForm } from './schema';
import type { AuthSuccess, OtpChallenge } from './types';
import './LoginPage.css';

const SAVED_ID_KEY = 'savedUserId';

// "아이디 저장" 값은 브라우저 localStorage에 보관한다.
// 시크릿 모드 등에서는 저장소 접근이 실패할 수 있어 try/catch로 감싼다.
function readSavedId() {
  try {
    // ??(null 병합 연산자): 왼쪽이 null/undefined일 때만 오른쪽 값을 사용
    return localStorage.getItem(SAVED_ID_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeSavedId(userId: string | null) {
  try {
    if (userId) localStorage.setItem(SAVED_ID_KEY, userId);
    else localStorage.removeItem(SAVED_ID_KEY);
  } catch {
    // 저장소 사용 불가(시크릿 모드 등)는 무시
  }
}

export function LoginPage() {
  // ── Hook 호출 영역 (항상 최상단, 조건 없이) ──
  // useNavigate: 코드에서 화면을 이동시키는 함수를 돌려준다. 예) navigate('/dashboard')
  const navigate = useNavigate();
  const location = useLocation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAuth = useAuthStore((s) => s.setAuth);
  // TanStack Query의 mutation(저장·변경 요청). isPending/isError/error 등 요청 상태를 자동으로 관리해 준다.
  const loginMutation = useLoginMutation();
  // 2단계(OTP) 진행 중이면 서버가 준 challenge와 1단계에서 입력한 값을 보관. null이면 1단계 화면
  const [otp, setOtp] = useState<{ challenge: OtpChallenge; userId: string; rememberId: boolean } | null>(null);
  // 2단계에서 처음으로 돌아올 때 보여 줄 안내 (예: 인증 시간 만료)
  const [notice, setNotice] = useState<string>();

  const savedId = readSavedId();
  // useForm: RHF의 핵심 Hook.
  // - <LoginForm>: 제네릭으로 폼 값의 타입을 지정 → 필드 이름 오타를 컴파일 단계에서 잡아준다.
  // - resolver: 검증을 Zod 스키마에 맡긴다.
  // - defaultValues: 각 필드의 초기값 (모든 필드에 지정하는 것을 권장)
  // - control: 입력 컴포넌트를 이 폼에 연결할 때 넘기는 객체 / handleSubmit: 검증 후 제출 함수 실행
  const { control, handleSubmit } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { userId: savedId, password: '', rememberId: !!savedId }, // !!값 → boolean 변환
  });

  // RequireAuth가 넘겨준 "원래 가려던 경로". 없으면 '/'(기본 화면 또는 저장된 열린 메뉴가 열림).
  // `as { ... }`: TypeScript 타입 단언. location.state는 타입을 알 수 없으므로(unknown) 형태를 알려준다.
  // `?.`(옵셔널 체이닝): 앞의 값이 null/undefined이면 오류 없이 undefined를 반환.
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  // ── 조기 반환 (모든 Hook 호출 뒤에) ── 이미 로그인한 상태로 /login에 오면 바로 이동
  if (accessToken && !loginMutation.isSuccess) {
    return <Navigate to={from} replace />;
  }

  /** 로그인 완료 처리 (1단계에서 바로 완료되든, OTP 인증 후 완료되든 같음) */
  const finishLogin = (res: AuthSuccess, userId: string, rememberId: boolean) => {
    setAuth(res.accessToken, res.user); // Zustand 스토어에 토큰·사용자 저장 → 이후 API 요청에 토큰이 붙음
    writeSavedId(rememberId ? userId : null);
    // "30일간 생략"을 선택해 새 토큰을 받았으면 보관
    if (res.trustedDeviceToken) writeTrustedDevice(userId, res.trustedDeviceToken);
    navigate(from, { replace: true });
  };

  // 검증을 통과했을 때만 실행된다. 매개변수에서 구조 분해로 필요한 값만 꺼낸다.
  const onSubmit = ({ userId, password, rememberId }: LoginForm) => {
    setNotice(undefined);
    const trustedDeviceToken = readTrustedDevice(userId);
    // mutate(요청값, 옵션): API 호출 실행. 성공 시 onSuccess 콜백이 실행된다.
    loginMutation.mutate(
      { userId, password, trustedDeviceToken },
      {
        onSuccess: (res) => {
          // res.status로 응답 종류를 구별 (types.ts의 구별된 유니온)
          if (res.status === 'OK') {
            finishLogin(res, userId, rememberId);
            return;
          }
          // 보관한 신뢰 기기 토큰을 보냈는데도 OTP를 요구 → 만료·폐기된 토큰이므로 지운다
          if (trustedDeviceToken) writeTrustedDevice(userId, undefined);
          setOtp({ challenge: res, userId, rememberId });
        },
      },
    );
  };

  // ── 2단계: OTP 인증 화면 ──
  if (otp) {
    return (
      <div className="login-page">
        <Card className="login-card" variant="borderless">
          <OtpStep
            // key: 새 challenge(다시 로그인)마다 OtpStep을 새로 만들어 입력값·오류 상태를 초기화
            key={otp.challenge.otpToken}
            challenge={otp.challenge}
            userId={otp.userId}
            onVerified={(res) => finishLogin(res, otp.userId, otp.rememberId)}
            onRestart={(message) => {
              setOtp(null);
              setNotice(message);
              loginMutation.reset(); // 1단계 화면의 이전 오류 표시 제거
            }}
          />
        </Card>
      </div>
    );
  }

  // ── 화면(JSX) 반환 ──
  // 주의: JSX에서 HTML의 class 속성은 className으로 쓴다 (class는 JS 예약어).
  return (
    <div className="login-page">
      <Card className="login-card" variant="borderless">
        <div className="login-header">
          <Typography.Title level={3} style={{ margin: 0 }}>
            EC-PRO 전자구매시스템
          </Typography.Title>
          <Typography.Text type="secondary">계정 정보를 입력해 로그인하세요.</Typography.Text>
        </div>

        {notice && <Alert type="warning" showIcon title={notice} style={{ marginBottom: 16 }} />}

        {/* 로그인 API가 실패하면(예: 비밀번호 오류) 서버가 보낸 메시지를 표시 */}
        {loginMutation.isError && (
          <Alert type="error" showIcon title={getErrorMessage(loginMutation.error)} style={{ marginBottom: 16 }} />
        )}

        {/*
          AntD Form은 레이아웃(라벨 배치, 간격)과 Enter 키 제출 용도로만 쓰고, 값·검증은 RHF가 담당한다.
          onFinish(제출 시) → handleSubmit(onSubmit)()으로 RHF 검증을 실행.
        */}
        <Form layout="vertical" component="form" onFinish={() => handleSubmit(onSubmit)()}>
          {/* 공통 입력 컴포넌트. name은 스키마의 필드명과 같아야 한다 (shared/form/FormInput.tsx 참고) */}
          <FormInput
            name="userId"
            control={control}
            label="아이디"
            placeholder="아이디"
            size="large"
            prefix={<UserOutlined />}
            autoComplete="username"
            autoFocus={!savedId}
          />
          <FormInput
            name="password"
            control={control}
            label="비밀번호"
            type="password"
            placeholder="비밀번호"
            size="large"
            prefix={<LockOutlined />}
            autoComplete="current-password"
            autoFocus={!!savedId}
          />
          {/*
            Controller: RHF와 외부 UI 컴포넌트(AntD 등)를 연결하는 컴포넌트.
            render 함수가 받는 field(value, onChange 등)를 UI 컴포넌트의 속성에 연결한다.
            Checkbox는 값이 value가 아니라 checked이고 이벤트에서 e.target.checked를 꺼내야 해서 직접 연결했다.
            `...rest`(전개 구문): 나머지 속성(name, onBlur, ref)을 한꺼번에 넘긴다.
          */}
          <Controller
            name="rememberId"
            control={control}
            render={({ field: { value, onChange, ...rest } }) => (
              <Form.Item>
                <Checkbox {...rest} checked={value} onChange={(e) => onChange(e.target.checked)}>
                  아이디 저장
                </Checkbox>
              </Form.Item>
            )}
          />
          {/* htmlType="submit": 클릭 시 Form의 onFinish 실행. loading: 요청 중 스피너 표시 + 중복 클릭 방지 */}
          <Button type="primary" htmlType="submit" size="large" block loading={loginMutation.isPending}>
            로그인
          </Button>
        </Form>
      </Card>
    </div>
  );
}
