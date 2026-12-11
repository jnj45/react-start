/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { AuthUserRole } from './authUserRole';

export interface AuthUser {
  /** 아이디 */
  userId: string;
  /** 이름 */
  userName: string;
  /** 권한 */
  role: AuthUserRole;
  /** 부서명 */
  deptName: string;
}
