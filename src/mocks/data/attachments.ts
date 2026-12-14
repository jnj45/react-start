/**
 * 첨부파일 샘플데이터 (MSW 전용). 백엔드 db/sample/R__sample_data.sql 과 같은 첨부파일 ID·파일
 *   - 샘플 파일은 목록 표시용 정보만 있고 내용(content)이 없다 → 다운로드하면 404 (백엔드와 같음)
 *   - 화면에서 올린 파일은 내용을 메모리에 보관한다 (새로고침하면 사라짐)
 *   - 삭제는 useYn = 'N' 으로만 바꾼다 (백엔드와 같은 규칙)
 */
export type MockAttachment = {
  attachId: string;
  attachSeq: number;
  orgFileName: string;
  fileSize: number;
  useYn: 'Y' | 'N';
  /** 업로드한 파일 내용. 샘플은 없음 */
  content?: Blob;
};

/** 구매요청 샘플 번호(3, 4, 12) → 첨부파일 ID */
export const sampleAttachId = (no: number) => `00000000-0000-4000-8000-${String(no).padStart(12, '0')}`;

export const attachments: MockAttachment[] = [
  { attachId: sampleAttachId(3), attachSeq: 1, orgFileName: '경비용역_과업지시서.pdf', fileSize: 482_133, useYn: 'Y' },
  { attachId: sampleAttachId(4), attachSeq: 1, orgFileName: '전기설비_설계도면.dwg', fileSize: 3_215_870, useYn: 'Y' },
  { attachId: sampleAttachId(4), attachSeq: 2, orgFileName: '공사내역서.xlsx', fileSize: 88_412, useYn: 'Y' },
  { attachId: sampleAttachId(12), attachSeq: 1, orgFileName: '소방설비_점검결과.pdf', fileSize: 1_204_551, useYn: 'Y' },
];

/** 사용 중인 파일 목록 (화면에 나가는 모양, 순번 순) */
export function findAttachments(attachId: string) {
  return attachments
    .filter((a) => a.attachId === attachId && a.useYn === 'Y')
    .sort((a, b) => a.attachSeq - b.attachSeq)
    .map(({ attachId, attachSeq, orgFileName, fileSize }) => ({ attachId, attachSeq, orgFileName, fileSize }));
}
