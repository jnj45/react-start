/**
 * 첨부파일 목록 (조회용). 상세 표(DetailField) 안에 넣어 쓰는 공통 컴포넌트.
 * 사용 예) <DetailField label="첨부파일"><AttachList files={d.attachments} /></DetailField>
 *   - 파일이 없으면 '등록된 파일이 없습니다.' 안내
 *   - 등록·내려받기는 아직 구현하지 않음 (기능이 생기면 이 컴포넌트를 넓힌다)
 */
import { FileOutlined, PaperClipOutlined } from '@ant-design/icons';
import { formatFileSize } from '../utils/text';
import './file.css';

/** 업무별 첨부 타입(예: 구매요청 Attachment)이 이 필드만 가지면 그대로 넘길 수 있다 */
export type AttachFile = {
  fileId: string;
  fileName: string;
  size: number; // byte
};

export function AttachList({ files }: { files: AttachFile[] }) {
  return (
    <div className="attach-box">
      {files.length === 0 ? (
        <span className="attach-empty">
          <FileOutlined /> 등록된 파일이 없습니다.
        </span>
      ) : (
        <ul className="attach-list">
          {/* 목록을 그릴 때 key는 데이터의 고유값(fileId)으로 준다 (배열 index는 순서가 바뀌면 틀어짐) */}
          {files.map((f) => (
            <li key={f.fileId}>
              <PaperClipOutlined /> {f.fileName} <span className="attach-size">({formatFileSize(f.size)})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
