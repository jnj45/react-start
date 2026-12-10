/**
 * 사용자별 즐겨찾기 초기 샘플데이터 (MSW 전용, key: userId → menuId 목록)
 * MSW는 브라우저 메모리에서 동작하므로 새로고침하면 이 초기값으로 돌아간다.
 */
export const initialFavorites: Record<string, string[]> = {
  admin: ['system.basic.user', 'stats.by-manager'],
  user1: [],
};
