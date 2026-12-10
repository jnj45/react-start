/**
 * 공통 API 클라이언트 (Axios). 모든 업무 API는 반드시 이 apiClient를 사용한다.
 *
 * [Axios 인터셉터]
 * - 요청 인터셉터: 모든 요청이 서버로 나가기 "직전"에 실행 → 인증 토큰을 헤더에 자동으로 붙임
 * - 응답 인터셉터: 모든 응답을 화면 코드가 받기 "직전"에 실행 → 401(인증 만료) 같은 공통 오류 처리
 * - 덕분에 화면마다 토큰 처리·공통 오류 처리 코드를 반복하지 않는다.
 *
 * [Promise]
 * - axios 호출은 Promise(나중에 완료되는 작업)를 반환한다. 성공은 .then / await, 실패는 .catch / try-catch로 받는다.
 */
import axios, { isAxiosError } from 'axios';
import { useAuthStore } from '../../features/auth/authStore';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL, // .env.development의 값 (예: /api) → '/auth/login'이 '/api/auth/login'이 됨
  timeout: 30_000, // 30초 (숫자의 _는 가독성용 구분자)
});

apiClient.interceptors.request.use((config) => {
  // 컴포넌트 밖이므로 Hook 대신 getState()로 스토어 값을 읽는다 (authStore.ts 참고)
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`; // 템플릿 문자열: `...${변수}...`
  return config;
});

apiClient.interceptors.response.use(
  (res) => res, // 성공 응답은 그대로 통과
  (error) => {
    // 로그인·OTP 인증 요청 자체의 401(비밀번호·인증번호 오류)은 화면에서 처리하고,
    // 그 외 401은 세션 만료로 보고 로그인 화면으로 보낸다.
    const url = error.config?.url ?? '';
    const isLoginRequest = url.endsWith('/auth/login') || url.endsWith('/auth/otp/verify');
    if (isAxiosError(error) && error.response?.status === 401 && !isLoginRequest) {
      useAuthStore.getState().clear();
      // 컴포넌트 밖이라 useNavigate를 쓸 수 없으므로 브라우저 이동 사용
      window.location.replace('/login');
    }
    // 오류를 다시 던져서 호출한 쪽(useMutation의 onError, isError 등)도 실패를 알 수 있게 한다.
    return Promise.reject(error);
  },
);

/** 서버 오류 응답({ message })에서 사용자에게 보여줄 메시지를 꺼낸다. */
export function getErrorMessage(error: unknown, fallback = '요청 처리 중 오류가 발생했습니다.') {
  // isAxiosError<응답타입>: axios 오류인지 확인하면서 response.data의 타입도 지정 (타입 가드)
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
}
