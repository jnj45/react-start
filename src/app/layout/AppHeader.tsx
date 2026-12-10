/**
 * 최상단 헤더: [로고 시스템명]                 [언어] [사용자] [알림] [설정] [로그아웃]
 * 언어 전환·알림·설정은 아직 동작하지 않는 자리표시(추후 구현)다.
 */
import { Select, Tooltip } from 'antd';
import { BellOutlined, LogoutOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons';
import { useAuthStore } from '../../features/auth/authStore';
import { useLogout } from '../../features/auth/api';

export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  return (
    <header className="app-header">
      <div className="app-logo">
        <span className="app-logo-mark">EC-PRO</span>
        <span className="app-logo-text">전자구매시스템</span>
      </div>
      <div className="app-header-right">
        <Select
          size="small"
          variant="borderless"
          defaultValue="KOR"
          options={[{ value: 'KOR', label: 'KOR' }]}
          aria-label="언어 선택"
        />
        {user && (
          <span className="app-user">
            <UserOutlined /> {user.userName}({user.userId}/{user.deptName}) 님
          </span>
        )}
        <Tooltip title="알림 (추후 구현)">
          <button type="button" className="icon-button" aria-label="알림">
            <BellOutlined />
          </button>
        </Tooltip>
        <Tooltip title="설정 (추후 구현)">
          <button type="button" className="icon-button" aria-label="설정">
            <SettingOutlined />
          </button>
        </Tooltip>
        <Tooltip title="로그아웃">
          <button type="button" className="icon-button" aria-label="로그아웃" onClick={logout}>
            <LogoutOutlined />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
