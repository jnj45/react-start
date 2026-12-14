/**
 * 첨부파일 공통 API (shared/file/AttachFiles 전용). 호출 함수는 백엔드 명세에서 생성된 것을 쓴다 (orval.config.ts)
 *   GET    /attachments/{attachId}                            사용 중인 파일 목록
 *   POST   /attachments?attachId=   (multipart: files)        업로드 (attachId 없으면 신규) → { attachId, attachments }
 *   DELETE /attachments/{attachId}?attachSeqs=1&attachSeqs=2  삭제 → 남은 파일 목록
 *   GET    /attachments/{attachId}/download?attachSeq=1       다운로드 (attachSeq 없으면 전체 zip)
 *
 * 업로드·삭제 응답이 "그 첨부파일 ID의 전체 목록"이므로 다시 조회하지 않고 캐시에 바로 넣는다 (setQueryData).
 */
import { useQuery } from '@tanstack/react-query';
import { isAxiosError, type AxiosProgressEvent } from 'axios';
import {
  attachmentDeleteFiles,
  attachmentDownloadFiles,
  attachmentUploadFiles,
  findAttachments,
} from '../api/generated/endpoints';
import type { Attachment } from '../api/generated/model';
import { queryClient } from '../api/queryClient';
import { parseFileSize } from '../utils/text';

/** 용량 한도 (byte). 값은 .env 의 VITE_ATTACH_* (백엔드 app.attachment 와 같은 값으로 맞춘다) */
export const ATTACH_LIMITS = {
  maxFileSize: parseFileSize(import.meta.env.VITE_ATTACH_MAX_FILE_SIZE),
  maxTotalSize: parseFileSize(import.meta.env.VITE_ATTACH_MAX_TOTAL_SIZE),
};

/** 전체 다운로드 파일명 (백엔드 AttachmentService.ZIP_FILE_NAME 과 같게) */
const ZIP_FILE_NAME = '첨부파일.zip';

const attachmentsKey = (attachId: string) => ['attachments', attachId];

/** 첨부파일 목록. attachId가 비어 있으면(첨부 없음) 조회하지 않는다 */
export function useAttachments(attachId: string) {
  return useQuery({
    queryKey: attachmentsKey(attachId),
    queryFn: () => findAttachments(attachId),
    enabled: !!attachId,
    staleTime: 0, // 화면을 열 때마다 최신 목록 (다른 사용자가 바꿨을 수 있음)
  });
}

/**
 * 업로드. attachId가 ''이면 서버가 새 ID를 매긴다.
 * @param onProgress 진행률(0~100). axios의 onUploadProgress가 전송량을 알려 준다
 */
export async function uploadAttachments(attachId: string, files: File[], onProgress: (percent: number) => void) {
  const result = await attachmentUploadFiles({ files }, attachId ? { attachId } : undefined, {
    timeout: 0, // 큰 파일은 공통 제한시간(30초)을 넘을 수 있으므로 업로드는 제한 없음
    // [onUploadProgress] 브라우저가 요청 본문을 보내는 동안 여러 번 호출된다. total이 없을 수도 있어 확인
    onUploadProgress: (e: AxiosProgressEvent) => {
      if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  queryClient.setQueryData(attachmentsKey(result.attachId), result.attachments);
  return result;
}

/** 삭제 (서버는 사용여부만 N으로 바꾼다) → 남은 목록 */
export async function deleteAttachments(attachId: string, attachSeqs: number[]) {
  const remaining = await attachmentDeleteFiles(
    attachId,
    { attachSeqs },
    // axios 기본은 배열을 attachSeqs[]=1&attachSeqs[]=2 로 보낸다. indexes: null → attachSeqs=1&attachSeqs=2 (Spring 형식)
    { paramsSerializer: { indexes: null } },
  );
  queryClient.setQueryData(attachmentsKey(attachId), remaining);
  return remaining;
}

/**
 * 다운로드. file을 주면 그 파일 하나, 없으면 전체를 zip으로.
 * 인증 토큰이 헤더로 가야 하므로 <a href>로 바로 열지 않고, 내용을 Blob으로 받은 뒤 브라우저 저장을 일으킨다.
 */
export async function downloadAttachments(attachId: string, file?: Attachment) {
  try {
    const blob = await attachmentDownloadFiles(attachId, file ? { attachSeq: file.attachSeq } : undefined, {
      timeout: 0,
    });
    saveBlob(blob, file ? file.orgFileName : ZIP_FILE_NAME);
  } catch (e) {
    throw await withJsonErrorBody(e);
  }
}

/** Blob을 파일로 저장: 임시 URL을 만든 <a download>를 클릭한 뒤 URL을 해제한다 */
function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // 클릭 직후 해제하면 일부 브라우저에서 저장이 취소되므로 잠시 뒤 해제
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * responseType: 'blob' 요청은 오류 응답({ message })도 Blob으로 온다.
 * JSON으로 바꿔 넣어 두면 getErrorMessage(client.ts)가 서버 메시지를 그대로 꺼낼 수 있다.
 */
async function withJsonErrorBody(error: unknown) {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      // JSON이 아니면 그대로 둔다 (기본 오류 문구 표시)
    }
  }
  return error;
}
