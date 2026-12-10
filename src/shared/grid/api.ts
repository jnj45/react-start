/**
 * 그리드 개인화 설정 API (사용자별 열 너비·표시여부·순서)
 * - GET    /grid-settings/:gridId   저장된 설정 (없으면 null)
 * - PUT    /grid-settings/:gridId   저장 (본문: { layout })
 * - DELETE /grid-settings/:gridId   초기화
 * 로그인 사용자는 서버가 인증 토큰으로 판단하므로 요청에 사용자 ID를 넣지 않는다.
 * TanStack Query 기본 사용법은 features/auth/api.ts, 캐시 키 공유는 app/menu/api.ts 상단 참고.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { apiClient, getErrorMessage } from '../api/client';
import type { GridLayoutSetting } from './gridLayout';

export type GridSettings = { layout: GridLayoutSetting[] };

const settingsKey = (gridId: string) => ['grid-settings', gridId];
// encodeURIComponent: gridId에 '.' 외의 특수문자가 들어가도 URL이 깨지지 않게 한다
const settingsUrl = (gridId: string) => `/grid-settings/${encodeURIComponent(gridId)}`;

/** 저장된 설정 조회. 설정이 없으면 data가 null */
export function useGridSettings(gridId: string) {
  return useQuery({
    queryKey: settingsKey(gridId),
    queryFn: () => apiClient.get<GridSettings | null>(settingsUrl(gridId)).then((r) => r.data),
    // 설정은 이 사용자 본인만 바꾸고, 바꿀 때마다 아래 mutation이 캐시를 직접 갱신하므로 다시 조회할 필요가 없다
    staleTime: Infinity,
    retry: false, // 실패하면 바로 기본 배치로 그리드를 띄운다 (개인화 때문에 업무 화면이 늦게 뜨지 않게)
  });
}

/** 설정 저장(layout 전달) / 초기화(null 전달) */
export function useSaveGridSettings(gridId: string) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (layout: GridLayoutSetting[] | null) =>
      layout ? apiClient.put(settingsUrl(gridId), { layout }) : apiClient.delete(settingsUrl(gridId)),
    // setQueryData: 서버에 다시 묻지 않고 캐시를 저장한 값으로 바꾼다.
    // → 탭을 닫았다 다시 열어도(그리드 재생성) 방금 저장한 설정이 바로 적용된다.
    onSuccess: (_res, layout) =>
      queryClient.setQueryData<GridSettings | null>(settingsKey(gridId), layout && { layout }),
    onError: (error) => message.error(getErrorMessage(error, '그리드 설정을 저장하지 못했습니다.')),
  });
}
