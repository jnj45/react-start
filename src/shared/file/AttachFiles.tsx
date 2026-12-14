/**
 * 첨부파일 공통 컴포넌트 — 드래그앤드롭 첨부, 목록(원 파일명·크기), 선택 삭제, 다운로드, 업로드 진행바.
 * 명세: docs/spec/첨부파일공통-fe.md / 서버 API: shared/file/api.ts
 *
 * 사용 예) 상세 표(DetailField) 안에 넣는다. 예시는 features/purchase/request/PurchaseRequestPopup.tsx
 *   조회만:    <AttachFiles attachId={d.attachId} readOnly />
 *   등록·수정: const attachRef = useRef<AttachFilesHandle>(null);
 *              <AttachFiles ref={attachRef} attachId={d.attachId} />   (신규 문서면 attachId="")
 *              저장 버튼에서:
 *                if (!changed && !attachRef.current?.isDirty()) → '변경사항이 없습니다.'
 *                await attachRef.current!.commit((attachId) => 문서저장({ ...body, attachId }))
 *
 * [저장 시 일괄 반영] 파일을 놓거나 삭제해도 화면 목록에만 표시하고 서버에는 아직 보내지 않는다.
 *   업무 화면의 [저장]에서 commit(문서저장함수)을 부르면 이 순서로 처리한다.
 *     1) 추가한 파일 업로드 (진행바 표시) → 첨부파일 ID를 받는다 (처음 올리면 서버가 새로 매김)
 *     2) 문서저장함수(첨부파일 ID) 실행 → 업무 문서에 첨부파일 ID 저장
 *     3) 삭제한 파일 삭제 (문서 저장이 성공했을 때만)
 *   팝업을 저장하지 않고 닫으면 아무것도 서버에 반영되지 않는다.
 *   1)은 성공하고 2)가 실패하면 올린 파일은 서버 목록이 되고, 다시 저장하면 업로드 없이 2)부터 진행한다.
 *
 * [입력 검증] 파일을 추가할 때 파일당 용량·전체 용량(.env의 VITE_ATTACH_*)을 검사해 넘으면 알림 후 제외한다.
 *   서버도 같은 한도(+ 금지 확장자 등)를 다시 검사하며, 그 오류는 commit이 던지는 오류의 메시지로 전달된다.
 */
import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { App, Button, Checkbox, Progress, Tag, Upload } from 'antd';
import { DeleteOutlined, DownloadOutlined, FileOutlined, InboxOutlined, PaperClipOutlined } from '@ant-design/icons';
import { getErrorMessage } from '../api/client';
import type { Attachment } from '../api/generated/model';
import { formatFileSize } from '../utils/text';
import { ATTACH_LIMITS, deleteAttachments, downloadAttachments, uploadAttachments, useAttachments } from './api';
import './file.css';

/** 부모가 ref로 호출하는 기능 (useImperativeHandle로 제공. 사용법은 StdGrid.tsx의 StdGridHandle과 같다) */
export type AttachFilesHandle = {
  /** 저장할 첨부 변경(추가·삭제, 새 첨부파일 ID)이 있는지 */
  isDirty: () => boolean;
  /**
   * 첨부 변경을 서버에 반영하면서 문서를 저장한다 (위 [저장 시 일괄 반영] 순서).
   * save가 돌려준 값을 그대로 돌려준다. 업로드·save가 실패하면 그 오류를 던진다
   * (삭제만 실패하면 문서는 저장된 것이므로 던지지 않고 경고만 보여 준다).
   */
  commit: <T>(save: (attachId: string) => Promise<T>) => Promise<T>;
};

type AttachFilesProps = {
  /** 문서에 저장된 첨부파일 ID (첨부가 없으면 ''). 처음 값으로만 쓰고 업로드 후 새 ID는 컴포넌트가 기억한다 */
  attachId: string;
  /** true = 조회 전용 (다운로드만) */
  readOnly?: boolean;
  ref?: Ref<AttachFilesHandle>;
};

/** 화면 목록의 한 줄: 서버에 있는 파일(server) 또는 아직 올리지 않은 파일(file) */
type Row = { key: string; name: string; size: number; server?: Attachment; file?: File };

export function AttachFiles({ attachId: initialAttachId, readOnly, ref }: AttachFilesProps) {
  const { message } = App.useApp();
  const [attachId, setAttachId] = useState(initialAttachId);
  const { data: serverFiles = [], isFetching } = useAttachments(attachId);

  // 저장 전까지 화면에서만 바뀌는 "입력 중" 값 → 컴포넌트 state (서버 목록 자체는 복사하지 않고 Query 캐시를 쓴다)
  const [pending, setPending] = useState<{ key: string; file: File }[]>([]); // 추가한 파일
  const [removedSeqs, setRemovedSeqs] = useState<number[]>([]); // 삭제한 서버 파일의 순번
  const [checked, setChecked] = useState<string[]>([]); // 체크한 줄의 key
  const [progress, setProgress] = useState<number>(); // 업로드 진행률 (undefined = 업로드 중 아님)
  const [busy, setBusy] = useState(false); // commit 처리 중 → 추가·삭제 막음
  const boxRef = useRef<HTMLDivElement>(null);
  const keySeq = useRef(0); // 추가한 파일마다 고유 key를 매기는 번호

  const rows: Row[] = [
    ...serverFiles
      .filter((f) => !removedSeqs.includes(f.attachSeq))
      .map((f) => ({ key: `s${f.attachSeq}`, name: f.orgFileName, size: f.fileSize, server: f })),
    ...pending.map((p) => ({ key: p.key, name: p.file.name, size: p.file.size, file: p.file })),
  ];
  // [reduce] 배열을 하나의 값으로 모은다: 0부터 시작해 각 줄의 크기를 더함
  const totalSize = rows.reduce((sum, r) => sum + r.size, 0);
  const editable = !readOnly && !busy;

  /** 파일 추가: 용량을 검사해 통과한 파일만 목록에 넣는다 */
  const addFiles = (files: File[]) => {
    const { maxFileSize, maxTotalSize } = ATTACH_LIMITS;
    const empty = files.filter((f) => f.size === 0);
    const tooBig = files.filter((f) => f.size > maxFileSize);
    let accepted = files.filter((f) => f.size > 0 && f.size <= maxFileSize);

    if (empty.length > 0) {
      message.warning(`빈 파일은 첨부할 수 없습니다. (${empty.map((f) => f.name).join(', ')})`);
    }
    if (tooBig.length > 0) {
      message.warning(
        `파일당 최대 용량(${formatFileSize(maxFileSize)})을 초과한 파일은 제외했습니다. (${tooBig.map((f) => f.name).join(', ')})`,
      );
    }
    const addSize = accepted.reduce((sum, f) => sum + f.size, 0);
    if (accepted.length > 0 && totalSize + addSize > maxTotalSize) {
      message.warning(
        `전체 첨부 용량이 최대 용량(${formatFileSize(maxTotalSize)})을 초과합니다. ` +
          `(현재 ${formatFileSize(totalSize)}, 추가 ${formatFileSize(addSize)})`,
      );
      accepted = [];
    }
    if (accepted.length === 0) return;
    setPending((prev) => [...prev, ...accepted.map((file) => ({ key: `p${++keySeq.current}`, file }))]);
  };

  /** 체크한 파일 삭제: 추가한 파일은 목록에서 빼고, 서버 파일은 삭제 예정으로 표시한다 (실제 삭제는 저장 때) */
  const removeChecked = () => {
    const targets = rows.filter((r) => checked.includes(r.key));
    if (targets.length === 0) {
      message.warning({ key: 'attach', content: '삭제할 파일을 선택하세요.' });
      return;
    }
    setPending((prev) => prev.filter((p) => !checked.includes(p.key)));
    // flatMap: 서버 파일이면 [순번], 아니면 [] → 서버 파일의 순번만 모인다
    setRemovedSeqs((prev) => [...prev, ...targets.flatMap((r) => (r.server ? [r.server.attachSeq] : []))]);
    setChecked([]);
  };

  /** 다운로드: file이 없으면 전체(zip) */
  const download = async (file?: Attachment) => {
    message.loading({ key: 'attach-download', content: '다운로드 중입니다...', duration: 0 });
    try {
      await downloadAttachments(attachId, file);
      message.destroy('attach-download');
    } catch (e) {
      message.error({ key: 'attach-download', content: `다운로드에 실패하였습니다. (${getErrorMessage(e)})` });
    }
  };

  // [useImperativeHandle] 부모가 ref로 부를 함수. 의존성 배열을 생략하면 렌더링마다 새로 만들어 항상 최신 state를 본다
  useImperativeHandle(ref, () => ({
    isDirty: () => pending.length > 0 || removedSeqs.length > 0 || attachId !== initialAttachId,

    commit: async (save) => {
      setBusy(true);
      try {
        let id = attachId;
        // 1) 추가한 파일 업로드
        if (pending.length > 0) {
          setProgress(0);
          // 진행바가 보이도록 첨부 영역으로 스크롤 (팝업 아래쪽에 있을 수 있음)
          boxRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          const result = await uploadAttachments(
            id,
            pending.map((p) => p.file),
            setProgress,
          );
          id = result.attachId;
          setAttachId(id);
          setPending([]); // 이제 서버 목록(캐시)에 들어 있다
          setChecked([]);
        }
        // 2) 문서 저장
        const saved = await save(id);
        // 3) 삭제한 파일 삭제
        if (removedSeqs.length > 0) {
          try {
            await deleteAttachments(id, removedSeqs);
            setRemovedSeqs([]);
          } catch (e) {
            message.warning(`저장되었으나 첨부파일 삭제에 실패하였습니다. (${getErrorMessage(e)})`);
          }
        }
        return saved;
      } finally {
        setBusy(false);
        setProgress(undefined);
      }
    },
  }));

  const allChecked = rows.length > 0 && checked.length === rows.length;

  return (
    <div ref={boxRef} className="attach-box">
      {!readOnly && (
        <Upload.Dragger
          className="attach-drop"
          multiple
          disabled={busy}
          showUploadList={false}
          // beforeUpload: 파일을 고를 때마다 파일별로 불린다 (fileList = 이번에 고른 전체).
          //   첫 파일일 때 한 번에 처리하고, LIST_IGNORE로 AntD의 자동 업로드·자체 목록을 막는다 (업로드는 commit에서)
          beforeUpload={(file, fileList) => {
            if (file === fileList[0]) addFiles(fileList);
            return Upload.LIST_IGNORE;
          }}
        >
          <span className="attach-drop-text">
            <InboxOutlined /> 파일을 이곳에 끌어다 놓거나 클릭하여 선택하세요.
            <span className="attach-muted">
              (파일당 {formatFileSize(ATTACH_LIMITS.maxFileSize)}, 전체 {formatFileSize(ATTACH_LIMITS.maxTotalSize)}
              까지)
            </span>
          </span>
        </Upload.Dragger>
      )}

      <div className="attach-toolbar">
        {!readOnly && (
          <Checkbox
            checked={allChecked}
            indeterminate={checked.length > 0 && !allChecked}
            disabled={!editable || rows.length === 0}
            onChange={(e) => setChecked(e.target.checked ? rows.map((r) => r.key) : [])}
          >
            전체선택
          </Checkbox>
        )}
        <span className="attach-muted">
          파일 {rows.length}개 · {formatFileSize(totalSize)}
          {!readOnly && ` / ${formatFileSize(ATTACH_LIMITS.maxTotalSize)}`}
        </span>
        <span className="attach-toolbar-extra">
          {!readOnly && (
            <Button size="small" icon={<DeleteOutlined />} disabled={!editable} onClick={removeChecked}>
              삭제
            </Button>
          )}
          <Button
            size="small"
            icon={<DownloadOutlined />}
            disabled={serverFiles.length === 0}
            onClick={() => void download()}
          >
            전체 다운로드
          </Button>
        </span>
      </div>

      {progress !== undefined && (
        <div className="attach-progress">
          <span className="attach-muted">파일 업로드 중...</span>
          <Progress percent={progress} size="small" status="active" aria-label="파일 업로드 진행률" />
        </div>
      )}

      {rows.length === 0 ? (
        <div className="attach-empty">
          <FileOutlined /> {isFetching ? '첨부파일을 불러오는 중입니다...' : '등록된 파일이 없습니다.'}
        </div>
      ) : (
        <ul className="attach-list">
          {/* 목록을 그릴 때 key는 데이터의 고유값으로 준다 (배열 index는 순서가 바뀌면 틀어짐) */}
          {rows.map((r) => (
            <li key={r.key}>
              {!readOnly && (
                <Checkbox
                  checked={checked.includes(r.key)}
                  disabled={!editable}
                  aria-label={`${r.name} 선택`}
                  onChange={(e) =>
                    setChecked((prev) => (e.target.checked ? [...prev, r.key] : prev.filter((k) => k !== r.key)))
                  }
                />
              )}
              <PaperClipOutlined />
              {/* 서버 파일만 내려받을 수 있다. 아직 올리지 않은 파일은 이름만 + '추가' 표시 */}
              {r.server ? (
                <Button
                  type="link"
                  size="small"
                  className="attach-name"
                  title="내려받기"
                  onClick={() => void download(r.server)}
                >
                  {r.name}
                </Button>
              ) : (
                <span className="attach-name">{r.name}</span>
              )}
              <span className="attach-muted">({formatFileSize(r.size)})</span>
              {r.file && <Tag color="blue">추가</Tag>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
