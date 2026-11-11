const routes: Record<string, string> = {
  '/api/ai/status': 'status', '/api/ai/generate': 'generate',
  '/api/ai/slides/regenerate': 'regenerate', '/api/ai/images/status': 'image-status',
  '/api/ai/images/generate': 'image-generate', '/api/ai/images/upload': 'image-upload',
  '/api/export/pptx': 'pptx', '/api/export/pdf': 'pdf',
  '/api/archive/status': 'archive-status', '/api/archive/import': 'archive-import'
};

export function slideFetch(path: string, init: RequestInit = {}) {
  const method = init.method || 'GET';
  let route = routes[path];
  let id: string | undefined;
  if (path === '/api/presentations') route = method === 'GET' ? 'list' : 'save';
  if (path.startsWith('/api/presentations/')) {
    id = path.slice('/api/presentations/'.length);
    route = method === 'DELETE' ? 'delete' : method === 'PATCH' ? 'patch' : 'get';
  }
  if (!route) throw new Error('Неизвестный маршрут презентаций.');
  const query = new URLSearchParams({route});
  if (id) query.set('id', id);
  const headers = new Headers(init.headers);
  if (method !== 'GET') headers.set('Content-Type', 'application/json');
  return fetch('/api/slides?' + query.toString(), {
    ...init, credentials: 'same-origin', headers, method: method === 'GET' ? 'GET' : 'POST'
  });
}
