/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type {
  Attachment,
  AttachmentDeleteFilesParams,
  AttachmentDownloadFilesParams,
  AttachmentUploadFilesBody,
  AttachmentUploadFilesParams,
  AttachmentUploadResponse,
  AuthUser,
  CodeItem,
  FindCodesParams,
  FindMessageBundle200,
  FindMessageBundleParams,
  Item,
  ItemSearchParams,
  JsonNode,
  LoginRequest,
  LoginResponse,
  MenuNode,
  Message,
  MessageSaveRequest,
  MessageSaveResponse,
  MessageSearchParams,
  OtpVerifyRequest,
  PurchaseRequest,
  PurchaseRequestDetailResponse,
  PurchaseRequestItem,
  PurchaseRequestSaveRequest,
  PurchaseRequestSaveResponse,
  PurchaseRequestSearchParams,
} from './model';

import { apiRequest } from '../request';
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];

/**
 * 여러 파일을 `files` 항목으로 올립니다. `attachId`가 **없으면 새 첨부파일 ID**를 매기고, **있으면 그 ID에 파일을 추가**합니다.
 * 응답의 `attachId`를 업무 문서 저장 요청(예: 구매요청 `attachId`)에 담아 보내세요.
 * 파일 1개 최대 용량, 첨부파일 ID 전체 최대 용량(기존 + 추가), 업로드 금지 확장자는 서버 설정(app.attachment)을 따릅니다.
 * @summary 첨부파일 업로드
 */
export const attachmentUploadFiles = (
  attachmentUploadFilesBody?: AttachmentUploadFilesBody,
  params?: AttachmentUploadFilesParams,
  options?: SecondParameter<typeof apiRequest<AttachmentUploadResponse>>,
) => {
  const formData =
    attachmentUploadFilesBody === undefined
      ? undefined
      : (() => {
          const formData = new FormData();
          if (attachmentUploadFilesBody?.files !== undefined) {
            attachmentUploadFilesBody?.files.forEach((value) => formData.append(`files`, value));
          }
          return formData;
        })();

  return apiRequest<AttachmentUploadResponse>(
    { url: `/attachments`, method: 'POST', headers: { 'Content-Type': 'multipart/form-data' }, data: formData, params },
    options,
  );
};

/**
 * 사용 중인 파일만 순번 순. 없는 첨부파일 ID면 빈 배열
 * @summary 첨부파일 목록
 */
export const findAttachments = (attachId: string, options?: SecondParameter<typeof apiRequest<Attachment[]>>) => {
  return apiRequest<Attachment[]>(
    { url: `/attachments/${encodeURIComponent(String(attachId))}`, method: 'GET' },
    options,
  );
};

/**
 * `attachSeqs`의 파일들을 삭제합니다 (사용여부만 N으로 바꾸고 실제 파일은 남깁니다). 하나라도 없으면 아무것도 삭제하지 않습니다.
 * 응답은 삭제 후 남은 파일 목록입니다.
 * @summary 첨부파일 삭제
 */
export const attachmentDeleteFiles = (
  attachId: string,
  params?: AttachmentDeleteFilesParams,
  options?: SecondParameter<typeof apiRequest<Attachment[]>>,
) => {
  return apiRequest<Attachment[]>(
    { url: `/attachments/${encodeURIComponent(String(attachId))}`, method: 'DELETE', params },
    options,
  );
};

/**
 * `attachSeq`가 있으면 그 파일 하나를 원 파일명으로, **없으면 사용 중인 파일 전체를 `첨부파일.zip`으로 압축**해서 내려줍니다.
 * 파일명은 `Content-Disposition` 헤더(`filename*=UTF-8''…`)에 있습니다.
 * @summary 첨부파일 다운로드
 */
export const attachmentDownloadFiles = (
  attachId: string,
  params?: AttachmentDownloadFilesParams,
  options?: SecondParameter<typeof apiRequest<Blob>>,
) => {
  return apiRequest<Blob>(
    {
      url: `/attachments/${encodeURIComponent(String(attachId))}/download`,
      method: 'GET',
      params,
      responseType: 'blob',
    },
    options,
  );
};

/**
 * 응답 `status`에 따라 다음 단계가 달라집니다.
 * - `OK`: 로그인 완료 → `accessToken`, `user` (신뢰 기기 토큰이 유효하면 OTP를 생략하고 바로 OK)
 * - `OTP_REQUIRED`: `otpToken`으로 **POST /auth/otp/verify** 호출
 * - `OTP_SETUP_REQUIRED`: `setup.otpauthUrl`을 QR 코드로 보여 OTP 앱에 등록한 뒤 **POST /auth/otp/verify** 호출
 * @summary 로그인 1단계: 아이디·비밀번호
 */
export const authLogin = (loginRequest: LoginRequest, options?: SecondParameter<typeof apiRequest<LoginResponse>>) => {
  return apiRequest<LoginResponse>(
    { url: `/auth/login`, method: 'POST', headers: { 'Content-Type': 'application/json' }, data: loginRequest },
    options,
  );
};

/**
 * 서버에서 할 일은 없습니다. 프론트가 보관한 토큰을 지우면 로그아웃이 끝납니다.
 * @summary 로그아웃
 */
export const authLogout = (options?: SecondParameter<typeof apiRequest<void>>) => {
  return apiRequest<void>({ url: `/auth/logout`, method: 'POST' }, options);
};

/**
 * 현재 토큰의 사용자 정보. 화면을 새로고침했을 때 로그인 상태를 되살리는 데 쓴다.
 * @summary 내 정보
 */
export const authFindMe = (options?: SecondParameter<typeof apiRequest<AuthUser>>) => {
  return apiRequest<AuthUser>({ url: `/auth/me`, method: 'GET' }, options);
};

/**
 * 성공하면 `status: OK`와 `accessToken`을 받습니다.
 * `rememberDevice: true`로 보내면 `trustedDeviceToken`도 받으므로, 브라우저에 보관했다가 다음 로그인 요청에 보냅니다.
 * @summary 로그인 2단계: OTP 인증번호
 */
export const authVerifyOtp = (
  otpVerifyRequest: OtpVerifyRequest,
  options?: SecondParameter<typeof apiRequest<LoginResponse>>,
) => {
  return apiRequest<LoginResponse>(
    {
      url: `/auth/otp/verify`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: otpVerifyRequest,
    },
    options,
  );
};

/**
 * `useYn` 없이 호출하면 전체(그리드 표시용), `useYn=Y`면 사용 중인 코드만(검색조건·입력 콤보용)
 * @summary 그룹별 공통코드
 */
export const findCodes = (
  groupCode: string,
  params?: FindCodesParams,
  options?: SecondParameter<typeof apiRequest<CodeItem[]>>,
) => {
  return apiRequest<CodeItem[]>(
    { url: `/codes/${encodeURIComponent(String(groupCode))}`, method: 'GET', params },
    options,
  );
};

/**
 * 즐겨찾기한 화면 메뉴의 menuId 목록
 * @summary 즐겨찾기 목록
 */
export const menuFindFavorites = (options?: SecondParameter<typeof apiRequest<string[]>>) => {
  return apiRequest<string[]>({ url: `/favorites`, method: 'GET' }, options);
};

/**
 * @summary 즐겨찾기 등록
 */
export const menuAddFavorite = (menuId: string, options?: SecondParameter<typeof apiRequest<void>>) => {
  return apiRequest<void>({ url: `/favorites/${encodeURIComponent(String(menuId))}`, method: 'PUT' }, options);
};

/**
 * @summary 즐겨찾기 해제
 */
export const menuRemoveFavorite = (menuId: string, options?: SecondParameter<typeof apiRequest<void>>) => {
  return apiRequest<void>({ url: `/favorites/${encodeURIComponent(String(menuId))}`, method: 'DELETE' }, options);
};

/**
 * 저장된 설정 `{ "layout": [...] }`. 저장한 적이 없으면 `null`
 * @summary 그리드 설정 조회
 */
export const findGridSetting = (gridId: string, options?: SecondParameter<typeof apiRequest<JsonNode>>) => {
  return apiRequest<JsonNode>({ url: `/grid-settings/${encodeURIComponent(String(gridId))}`, method: 'GET' }, options);
};

/**
 * 본문 `{ "layout": [...] }` (그리드 레이아웃 배열). 기존 설정을 덮어쓴다.
 * @summary 그리드 설정 저장
 */
export const gridSettingSave = (
  gridId: string,
  jsonNode: JsonNode,
  options?: SecondParameter<typeof apiRequest<void>>,
) => {
  return apiRequest<void>(
    {
      url: `/grid-settings/${encodeURIComponent(String(gridId))}`,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      data: jsonNode,
    },
    options,
  );
};

/**
 * 저장된 설정을 지운다. 이후 조회하면 `null`
 * @summary 그리드 설정 초기화
 */
export const gridSettingReset = (gridId: string, options?: SecondParameter<typeof apiRequest<void>>) => {
  return apiRequest<void>({ url: `/grid-settings/${encodeURIComponent(String(gridId))}`, method: 'DELETE' }, options);
};

/**
 * 품목코드·품목명 부분 일치(대소문자 무시). 조건이 모두 비어 있으면 전체
 * @summary 품목 검색
 */
export const itemSearch = (params?: ItemSearchParams, options?: SecondParameter<typeof apiRequest<Item[]>>) => {
  return apiRequest<Item[]>({ url: `/items`, method: 'GET', params }, options);
};

/**
 * 로그인 사용자의 권한(ADMIN/USER)으로 볼 수 있는 메뉴만. 그룹 메뉴는 `children`, 화면 메뉴는 `path`만 가진다.
 * @summary 메뉴 트리
 */
export const findMenus = (options?: SecondParameter<typeof apiRequest<MenuNode[]>>) => {
  return apiRequest<MenuNode[]>({ url: `/menus`, method: 'GET' }, options);
};

/**
 * 메시지 코드·내용은 부분 일치(대소문자 무시), 빈 값이면 전체. 메시지 코드 → 언어 순
 * @summary 메시지 목록
 */
export const messageSearch = (
  params?: MessageSearchParams,
  options?: SecondParameter<typeof apiRequest<Message[]>>,
) => {
  return apiRequest<Message[]>({ url: `/messages`, method: 'GET', params }, options);
};

/**
 * 그리드의 신규 행과 수정 행을 한 번에 저장합니다. 행마다 `messageId`가 **없으면 등록**, **있으면 수정**합니다.
 * 수정 행은 메시지 코드·언어도 바꿀 수 있습니다. 한 행이라도 실패하면 아무것도 저장하지 않습니다.
 * 저장이 끝나면 메시지 캐시를 갱신합니다.
 * @summary 메시지 저장 (신규·수정 행)
 */
export const messageSave = (
  messageSaveRequest: MessageSaveRequest,
  options?: SecondParameter<typeof apiRequest<MessageSaveResponse>>,
) => {
  return apiRequest<MessageSaveResponse>(
    { url: `/messages`, method: 'POST', headers: { 'Content-Type': 'application/json' }, data: messageSaveRequest },
    options,
  );
};

/**
 * 사용 중(`useYn = Y`)인 메시지를 `{ "메시지 코드": "내용" }` 형태로 돌려줍니다 (서버 캐시에서 응답).
 * `{0}`, `{1}` 자리 표시는 화면에서 값으로 바꿉니다. 없는 언어면 빈 객체 `{}`.
 * @summary 화면용 메시지 묶음
 */
export const findMessageBundle = (
  params: FindMessageBundleParams,
  options?: SecondParameter<typeof apiRequest<FindMessageBundle200>>,
) => {
  return apiRequest<FindMessageBundle200>({ url: `/messages/bundle`, method: 'GET', params }, options);
};

/**
 * DB의 메시지를 지금 다시 읽어 서버 캐시를 바꿉니다. 저장 API(POST /messages)는 자동으로 갱신하므로 DB를 직접 고친 경우에 씁니다.
 * @summary 메시지 캐시 갱신
 */
export const messageRefreshCache = (options?: SecondParameter<typeof apiRequest<void>>) => {
  return apiRequest<void>({ url: `/messages/cache/refresh`, method: 'POST' }, options);
};

/**
 * 구매요청일자 `reqDateFrom`~`reqDateTo`는 필수이고 1년 이내로만 조회할 수 있습니다.
 * 코드 조건은 값이 있으면 일치, 빈 값이면 전체. 문자 조건은 부분 일치(대소문자 무시).
 * @summary 구매요청 목록
 */
export const purchaseRequestSearch = (
  params: PurchaseRequestSearchParams,
  options?: SecondParameter<typeof apiRequest<PurchaseRequest[]>>,
) => {
  return apiRequest<PurchaseRequest[]>({ url: `/purchase-requests`, method: 'GET', params }, options);
};

/**
 * `action`이 `DRAFT`면 작성중, `REQUEST`면 구매요청 상태로 저장합니다.
 * 구매요청번호는 서버가 새로 매기고, 구매요청자·요청부서는 로그인 사용자, 구매요청일자는 오늘로 서버가 정합니다.
 * @summary 구매요청 등록
 */
export const purchaseRequestCreate = (
  purchaseRequestSaveRequest: PurchaseRequestSaveRequest,
  options?: SecondParameter<typeof apiRequest<PurchaseRequestSaveResponse>>,
) => {
  return apiRequest<PurchaseRequestSaveResponse>(
    {
      url: `/purchase-requests`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: purchaseRequestSaveRequest,
    },
    options,
  );
};

/**
 * 헤더와 첨부파일 목록. 품목은 **GET /purchase-requests/{prNo}/items**
 * @summary 구매요청 상세
 */
export const purchaseRequestFindDetail = (
  prNo: string,
  options?: SecondParameter<typeof apiRequest<PurchaseRequestDetailResponse>>,
) => {
  return apiRequest<PurchaseRequestDetailResponse>(
    { url: `/purchase-requests/${encodeURIComponent(String(prNo))}`, method: 'GET' },
    options,
  );
};

/**
 * 본인이 작성한 **작성중** 건만 수정할 수 있습니다. 품목은 보낸 목록으로 모두 바뀝니다.
 * 회사(`company`)는 바꿀 수 없어 보내도 무시합니다.
 * @summary 구매요청 수정 (작성중 건)
 */
export const purchaseRequestUpdate = (
  prNo: string,
  purchaseRequestSaveRequest: PurchaseRequestSaveRequest,
  options?: SecondParameter<typeof apiRequest<PurchaseRequestSaveResponse>>,
) => {
  return apiRequest<PurchaseRequestSaveResponse>(
    {
      url: `/purchase-requests/${encodeURIComponent(String(prNo))}`,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      data: purchaseRequestSaveRequest,
    },
    options,
  );
};

/**
 * 순번 순. 없는 구매요청번호면 빈 배열
 * @summary 구매요청 품목 목록
 */
export const purchaseRequestFindItems = (
  prNo: string,
  options?: SecondParameter<typeof apiRequest<PurchaseRequestItem[]>>,
) => {
  return apiRequest<PurchaseRequestItem[]>(
    { url: `/purchase-requests/${encodeURIComponent(String(prNo))}/items`, method: 'GET' },
    options,
  );
};

export type AttachmentUploadFilesResult = NonNullable<Awaited<ReturnType<typeof attachmentUploadFiles>>>;
export type FindAttachmentsResult = NonNullable<Awaited<ReturnType<typeof findAttachments>>>;
export type AttachmentDeleteFilesResult = NonNullable<Awaited<ReturnType<typeof attachmentDeleteFiles>>>;
export type AttachmentDownloadFilesResult = NonNullable<Awaited<ReturnType<typeof attachmentDownloadFiles>>>;
export type AuthLoginResult = NonNullable<Awaited<ReturnType<typeof authLogin>>>;
export type AuthLogoutResult = NonNullable<Awaited<ReturnType<typeof authLogout>>>;
export type AuthFindMeResult = NonNullable<Awaited<ReturnType<typeof authFindMe>>>;
export type AuthVerifyOtpResult = NonNullable<Awaited<ReturnType<typeof authVerifyOtp>>>;
export type FindCodesResult = NonNullable<Awaited<ReturnType<typeof findCodes>>>;
export type MenuFindFavoritesResult = NonNullable<Awaited<ReturnType<typeof menuFindFavorites>>>;
export type MenuAddFavoriteResult = NonNullable<Awaited<ReturnType<typeof menuAddFavorite>>>;
export type MenuRemoveFavoriteResult = NonNullable<Awaited<ReturnType<typeof menuRemoveFavorite>>>;
export type FindGridSettingResult = NonNullable<Awaited<ReturnType<typeof findGridSetting>>>;
export type GridSettingSaveResult = NonNullable<Awaited<ReturnType<typeof gridSettingSave>>>;
export type GridSettingResetResult = NonNullable<Awaited<ReturnType<typeof gridSettingReset>>>;
export type ItemSearchResult = NonNullable<Awaited<ReturnType<typeof itemSearch>>>;
export type FindMenusResult = NonNullable<Awaited<ReturnType<typeof findMenus>>>;
export type MessageSearchResult = NonNullable<Awaited<ReturnType<typeof messageSearch>>>;
export type MessageSaveResult = NonNullable<Awaited<ReturnType<typeof messageSave>>>;
export type FindMessageBundleResult = NonNullable<Awaited<ReturnType<typeof findMessageBundle>>>;
export type MessageRefreshCacheResult = NonNullable<Awaited<ReturnType<typeof messageRefreshCache>>>;
export type PurchaseRequestSearchResult = NonNullable<Awaited<ReturnType<typeof purchaseRequestSearch>>>;
export type PurchaseRequestCreateResult = NonNullable<Awaited<ReturnType<typeof purchaseRequestCreate>>>;
export type PurchaseRequestFindDetailResult = NonNullable<Awaited<ReturnType<typeof purchaseRequestFindDetail>>>;
export type PurchaseRequestUpdateResult = NonNullable<Awaited<ReturnType<typeof purchaseRequestUpdate>>>;
export type PurchaseRequestFindItemsResult = NonNullable<Awaited<ReturnType<typeof purchaseRequestFindItems>>>;
