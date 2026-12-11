/**
 * 인증 API 호출 함수와 TanStack Query Hook
 *
 * [TanStack Query 핵심]
 * - useQuery:    조회(GET). 결과를 캐시하고 data/isLoading/isError 상태를 제공. 예) 목록 조회
 * - useMutation: 생성·수정·삭제·로그인처럼 서버 상태를 바꾸는 요청. mutate()로 실행.
 *   mutationFn에 실제 API 함수를, onSuccess/onError에 결과 처리를 넣는다.
 * - 화면 컴포넌트는 axios를 직접 부르지 않고 이 파일의 Hook을 사용한다.
 *
 * [자동 생성 API 함수] authLogin·authVerifyOtp 같은 호출 함수와 요청 타입은 백엔드 명세에서 orval이 만든다
 *   (shared/api/generated, 설정은 orval.config.ts). 각 모듈의 api.ts는 그 함수로 Hook을 만드는 곳이다.
 *
 * [커스텀 Hook]
 * - "use"로 시작하는 일반 함수 안에서 다른 Hook들을 조합한 것. 로직을 여러 화면에서 재사용할 수 있다.
 * - 커스텀 Hook도 Hook 규칙(LoginPage.tsx 상단)을 그대로 따른다.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { authLogin, authLogout, authVerifyOtp } from '../../shared/api/generated/endpoints';
import type { LoginRequest, OtpVerifyRequest } from '../../shared/api/generated/model';
import { useAuthStore } from './authStore';
import { useTabStore } from '../../app/menu/tabStore';
import type { AuthSuccess, LoginResult } from './types';

/**
 * 로그인 API. 생성된 응답 타입(LoginResponse, 필드가 모두 선택)을 status로 구별되는 LoginResult로 바꿔 돌려준다.
 * [as 타입 단언] 실행 시 값은 그대로 두고 TypeScript에게 "이 값은 이 타입"이라고 알려 준다.
 *   status별 필드 규칙은 서버가 보장하므로(types.ts 상단) 여기서만 단언하고, 화면은 좁혀진 타입을 쓴다.
 */
export const authApi = {
  login: (body: LoginRequest) => authLogin(body).then((res) => res as LoginResult),
  // OTP 인증 성공 응답은 항상 status 'OK' (실패는 400·401·410 오류로 온다)
  verifyOtp: (body: OtpVerifyRequest) => authVerifyOtp(body).then((res) => res as AuthSuccess),
  logout: () => authLogout(),
};

/**
 * 로그인(1차: 아이디·비밀번호) mutation.
 * 응답이 'OK'일 수도, OTP 2차 인증 요청일 수도 있으므로 토큰 저장은 화면(LoginPage)에서 결과를 보고 한다.
 */
export function useLoginMutation() {
  return useMutation({ mutationFn: authApi.login });
}

/** OTP 2차 인증 mutation. 성공 응답은 로그인 완료(AuthSuccess) */
export function useVerifyOtpMutation() {
  return useMutation({ mutationFn: authApi.verifyOtp });
}

/** 로그아웃 함수를 돌려주는 Hook. 사용: const logout = useLogout(); <Button onClick={logout}> */
export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  // useQueryClient: AppProviders에서 만든 QueryClient(캐시)를 가져온다.
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // async/await: 비동기 작업(API 호출)이 끝날 때까지 기다렸다가 다음 줄을 실행
  return async () => {
    try {
      await authApi.logout();
    } catch {
      // 로그아웃 API 실패와 관계없이 클라이언트 세션은 정리한다.
    }
    clear();
    useTabStore.getState().clear(); // 열린 탭 닫기 (다음 로그인 시 저장된 열린 메뉴가 다시 열림)
    queryClient.clear(); // 이전 사용자의 조회 캐시(메뉴·즐겨찾기 포함)가 다음 사용자에게 보이지 않도록 비움
    navigate('/login', { replace: true });
  };
}
