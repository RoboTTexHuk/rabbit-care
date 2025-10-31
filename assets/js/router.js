const KNOWN_ROUTES = ['dashboard','tasks','weights','tips','settings','profile'];

function normalize(route){
  if (!route) return 'dashboard';
  return KNOWN_ROUTES.includes(route) ? route : 'dashboard';
}

export function getCurrentRoute(){
  const hash = (location.hash || '').replace(/^#\/?/, '');
  const [route] = hash.split('?');
  return normalize(route);
}

export function navigate(route){
  location.hash = `#/${normalize(route)}`;
}

export function initRouter(onRouteChange){
  const dispatch = ()=>{
    const route = getCurrentRoute();
    showPage(route);
    if (typeof onRouteChange === 'function') onRouteChange(route);
  };
  window.addEventListener('hashchange', dispatch);
  window.addEventListener('load', dispatch);
  dispatch();
}

export function showPage(route){
  const r = normalize(route);
  document.querySelectorAll('.page').forEach(el=>{
    el.classList.toggle('active', el.id === `page-${r}`);
  });
  document.querySelectorAll('.tabbar .tab').forEach(a=>{
    a.classList.toggle('active', a.dataset.route === r);
  });
}

