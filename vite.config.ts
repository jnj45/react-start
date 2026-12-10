/**
 * Vite 설정 (개발 서버·빌드 도구). 이 파일을 바꾸면 개발 서버가 자동으로 재시작된다.
 * - plugins: Vite 기능 확장
 *   - react(): JSX 변환, 저장 시 화면 즉시 갱신(HMR: Hot Module Replacement)
 *   - msw(): 개발 서버에서 MSW 워커 파일 제공 + 'virtual:msw' 모듈 생성 (main.tsx 참고)
 * - server.proxy: 개발 서버로 온 /api 요청을 백엔드(react-start-be, 8080)로 전달한다.
 *   브라우저 입장에서는 같은 주소(localhost:5173)로 요청하므로 CORS 설정이 필요 없다.
 *   VITE_USE_MOCK=true 인 동안은 MSW가 브라우저에서 먼저 응답하므로 프록시까지 오지 않는다.
 */
import react from '@vitejs/plugin-react'
import { msw } from 'msw/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), msw()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
