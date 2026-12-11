/**
 * 샘플 사용자 계정 (MSW 전용, 백엔드 구현 전까지 사용)
 * 샘플데이터는 mocks/data/ 아래 파일로만 관리한다 (CLAUDE.md).
 *
 * otpEnabled: 구글 OTP 2차 인증 사용 여부 (사용자별 설정)
 *   - admin: 사용 → 첫 로그인 때 QR 등록, 이후 매번 6자리 입력 (30일 기기 기억 가능)
 *   - user1: 미사용 → 비밀번호만으로 로그인
 */
import type { AuthUser } from '../../shared/api/generated/model';

// 교차 타입(&): AuthUser의 모든 필드 + 서버만 아는 필드(password, otpEnabled)를 가진 타입
export type MockUser = AuthUser & { password: string; otpEnabled: boolean };

export const mockUsers: MockUser[] = [
  { userId: 'admin', password: '1111', userName: '관리자', role: 'ADMIN', deptName: '정보시스템팀', otpEnabled: true },
  { userId: 'user1', password: '1111', userName: '홍길동', role: 'USER', deptName: '구매팀', otpEnabled: false },
];

/** 응답용 사용자 정보 (비밀번호 등 서버 전용 필드 제외) */
export function toAuthUser({ userId, userName, role, deptName }: MockUser): AuthUser {
  return { userId, userName, role, deptName };
}
