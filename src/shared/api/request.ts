/**
 * orval 생성 코드(shared/api/generated)가 API를 호출할 때 쓰는 함수 (orval의 "mutator").
 *
 * [왜 필요한가] orval은 API마다 호출 함수를 만들어 주는데, 그 함수들이 직접 axios를 부르면
 *   client.ts의 baseURL(/api)·토큰 헤더·401 처리 인터셉터를 거치지 않는다.
 *   orval 설정(orval.config.ts)의 mutator로 이 함수를 지정하면 생성된 모든 함수가 apiClient로 호출된다.
 *
 * [동작] 생성 함수가 { url, method, params, data }를 넘기면 apiClient로 요청하고, 응답 본문(data)만 돌려준다.
 *   예) purchaseRequestSearch(params) → apiRequest<PurchaseRequest[]>({ url: '/purchase-requests', method: 'GET', params })
 */
import type { AxiosRequestConfig } from 'axios';
import { apiClient } from './client';

/**
 * [제네릭 <T>] 호출할 때 정해지는 타입 변수. 생성 코드가 API마다 응답 타입을 T로 넣어 주므로
 *   반환값이 Promise<응답타입>이 된다.
 * options: 화면에서 생성 함수의 마지막 인자로 넘기는 추가 설정 (예: { signal } 요청 취소)
 */
export const apiRequest = <T>(config: AxiosRequestConfig, options?: AxiosRequestConfig): Promise<T> =>
  apiClient.request<T>({ ...config, ...options }).then((r) => r.data);
