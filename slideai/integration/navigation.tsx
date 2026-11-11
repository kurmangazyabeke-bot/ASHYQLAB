import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';

const context = createContext({path: '/', go: (_target: string, _replace = false) => {}});
function readPath() {
  const params = new URLSearchParams(location.search);
  const id = params.get('cloud') || params.get('id');
  if (id) return '/editor/' + encodeURIComponent(id);
  const view = params.get('view');
  return ['create', 'generate', 'library', 'editor'].includes(view || '') ? '/' + view : '/';
}
export function internalPath(target: string) {
  return /^\/(?:create|generate|library|editor(?:\/[A-Za-z0-9_%.-]+)?)?$/.test(target);
}
export function hrefFor(target: string) {
  if (!internalPath(target)) return target;
  if (target.startsWith('/editor/')) return '/presentation.html?cloud=' + encodeURIComponent(decodeURIComponent(target.slice(8)));
  return '/presentation.html' + (target === '/' ? '' : '?view=' + target.slice(1));
}
export function RouterProvider({children}: {children: React.ReactNode}) {
  const [path, setPath] = useState(readPath);
  useEffect(() => {
    const update = () => setPath(readPath());
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const value = useMemo(() => ({
    path,
    go(target: string, replace = false) {
      if (!internalPath(target)) return location.assign(target);
      history[replace ? 'replaceState' : 'pushState'](null, '', hrefFor(target));
      setPath(target);
      window.scrollTo(0, 0);
    }
  }), [path]);
  return <context.Provider value={value}>{children}</context.Provider>;
}
export function usePathname() { return useContext(context).path; }
export function useRouter() {
  const {go} = useContext(context);
  return useMemo(() => ({push: go, replace: (target: string) => go(target, true)}), [go]);
}
export function useParams() {
  const path = usePathname();
  return {id: path.startsWith('/editor/') ? decodeURIComponent(path.slice(8)) : undefined};
}
