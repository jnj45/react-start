/**
 * 사용자별 그리드 개인화 설정 초기 샘플데이터 (MSW 전용, key: userId → gridId → 설정)
 * 비어 있으면 모든 그리드가 기본 배치로 표시된다.
 */
import type { GridSettings } from '../../shared/grid/api';

export const initialGridSettings: Record<string, Record<string, GridSettings>> = {
  admin: {},
  user1: {},
};
