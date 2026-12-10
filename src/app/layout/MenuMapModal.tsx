/**
 * '전체메뉴 맵': 모든 메뉴를 대메뉴별 카드로 한 화면에 펼쳐 보여준다 (pptx 슬라이드 2).
 * 화면 메뉴를 클릭하면 해당 탭을 열고 창을 닫는다.
 */
import { Modal } from 'antd';
import { useMdi } from '../menu/useMdi';

type MenuMapModalProps = {
  open: boolean;
  onClose: () => void;
};

export function MenuMapModal({ open, onClose }: MenuMapModalProps) {
  const { index, openMenu } = useMdi();

  const handleOpen = (menuId: string) => {
    openMenu(menuId);
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null} // 확인/취소 버튼 없음
      title="Menu Map"
      width="calc(100vw - 48px)"
      style={{ top: 24 }}
      styles={{ body: { maxHeight: 'calc(100vh - 120px)', overflowY: 'auto' } }}
    >
      <div className="menu-map">
        {index?.tree.map((root) => (
          <section key={root.menuId} className="menu-map-card">
            <h3>{root.menuName}</h3>
            {root.children?.map((group) =>
              group.children ? (
                <div key={group.menuId} className="menu-map-group">
                  <div className="menu-map-group-title">{group.menuName}</div>
                  <ul>
                    {group.children.map((leaf) => (
                      <li key={leaf.menuId}>
                        <button type="button" className="menu-map-leaf" onClick={() => handleOpen(leaf.menuId)}>
                          - {leaf.menuName}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div key={group.menuId} className="menu-map-group">
                  <button
                    type="button"
                    className="menu-map-group-title menu-map-link"
                    onClick={() => handleOpen(group.menuId)}
                  >
                    {group.menuName}
                  </button>
                </div>
              ),
            )}
          </section>
        ))}
      </div>
    </Modal>
  );
}
