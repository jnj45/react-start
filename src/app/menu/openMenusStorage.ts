/**
 * '열린 메뉴 저장' 기능의 저장소 (브라우저 localStorage, 사용자별 키)
 * 저장해 두면 다음 로그인 시 해당 메뉴들이 탭으로 자동으로 열린다.
 * localStorage는 시크릿 모드 등에서 접근이 막힐 수 있어 항상 try/catch로 감싼다.
 */
export type SavedOpenMenus = {
  menuIds: string[];
  activeId?: string;
};

const keyOf = (userId: string) => `openMenus:${userId}`;

export function loadOpenMenus(userId: string): SavedOpenMenus | null {
  try {
    const raw = localStorage.getItem(keyOf(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedOpenMenus;
    return Array.isArray(parsed.menuIds) ? parsed : null;
  } catch {
    return null;
  }
}

/** 저장 성공 여부를 반환. 열린 메뉴가 없으면 저장된 값을 지운다. */
export function saveOpenMenus(userId: string, value: SavedOpenMenus): boolean {
  try {
    if (value.menuIds.length === 0) localStorage.removeItem(keyOf(userId));
    else localStorage.setItem(keyOf(userId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
