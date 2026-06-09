/** 前往登录页（带上当前端，使各角色的登录互相独立） */
export function goLogin() {
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname;
  let app = 'operator';
  if (params.get('inlet') === 'inspector') {
    app = 'inspector';
  } else if (params.get('inlet') === 'operator') {
    app = 'operator';
  } else if (path.startsWith('/operator')) {
    app = 'operator';
  } else if (path.startsWith('/supplier')) {
    app = sessionStorage.getItem('app') === 'inspector' ? 'inspector' : 'supplier';
  }
  window.location.href = `/login?app=${app}`;
}
