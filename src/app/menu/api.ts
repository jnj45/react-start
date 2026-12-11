/**
 * 메뉴·즐겨찾기 API Hook (TanStack Query 기본 사용법은 features/auth/api.ts 상단 참고)
 *
 * [queryKey]
 * - useQuery마다 고유한 키(배열)를 준다. 같은 키를 쓰는 컴포넌트들은 캐시를 공유하므로
 *   GNB·LNB·화면 제목 등 여러 곳에서 useMenus()를 불러도 API는 한 번만 호출된다.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { getErrorMessage } from '../../shared/api/client';
// 호출 함수는 백엔드 명세에서 자동 생성 (features/auth/api.ts 상단 참고)
import {
  findMenus,
  menuAddFavorite,
  menuFindFavorites,
  menuRemoveFavorite,
} from '../../shared/api/generated/endpoints';

const MENUS_KEY = ['menus'];
const FAVORITES_KEY = ['favorites'];

/** 로그인 사용자의 권한별 메뉴 트리 */
export function useMenus() {
  return useQuery({
    queryKey: MENUS_KEY,
    queryFn: () => findMenus(),
    staleTime: Infinity, // 로그인 동안 메뉴는 바뀌지 않으므로 다시 조회하지 않음 (로그아웃 시 캐시 비움)
  });
}

/** 즐겨찾기 menuId 목록 */
export function useFavorites() {
  return useQuery({
    queryKey: FAVORITES_KEY,
    queryFn: () => menuFindFavorites(),
    staleTime: Infinity,
  });
}

/**
 * 즐겨찾기 등록/해제 토글.
 * [낙관적 업데이트(optimistic update)] 서버 응답을 기다리지 않고 캐시를 먼저 바꿔 별 색이 즉시 바뀌게 하고,
 * 실패하면 원래 값으로 되돌린다. (onMutate → 실패 시 onError → 항상 onSettled 순서로 실행)
 */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ menuId, favorite }: { menuId: string; favorite: boolean }) =>
      favorite ? menuAddFavorite(menuId) : menuRemoveFavorite(menuId),

    onMutate: async ({ menuId, favorite }) => {
      await queryClient.cancelQueries({ queryKey: FAVORITES_KEY }); // 진행 중인 조회가 덮어쓰지 않게 취소
      const previous = queryClient.getQueryData<string[]>(FAVORITES_KEY) ?? [];
      queryClient.setQueryData<string[]>(
        FAVORITES_KEY,
        favorite ? [...previous, menuId] : previous.filter((id) => id !== menuId),
      );
      return { previous }; // 여기서 반환한 값이 onError의 세 번째 인자(context)로 전달됨
    },
    onError: (error, _vars, context) => {
      if (context) queryClient.setQueryData(FAVORITES_KEY, context.previous);
      message.error(getErrorMessage(error));
    },
    // invalidateQueries: 캐시를 "오래됨"으로 표시해 서버 값으로 다시 조회하게 한다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: FAVORITES_KEY }),
  });
}
