import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import Landing from '@/app/page';
import Create from '@/app/create/page';
import Generate from '@/app/generate/page';
import Editor from '@/app/editor/[id]/page';
import Library from '@/app/library/page';
import {PresentationProvider} from '@/context/presentation-context';
import {RouterProvider, usePathname} from './navigation';
import {ArchivePanel} from './archive-panel';
import Link from './link';

type User = {id: string; name: string; isAdmin?: boolean};
const auth = (window as Window & {AshyqAuth: any}).AshyqAuth;

function Routes({isAdmin}: {isAdmin?: boolean}) {
  const path = usePathname();
  if (path === '/create') return <Create />;
  if (path === '/generate') return <Generate />;
  if (path === '/library' || path === '/editor') return <>{isAdmin && <ArchivePanel />}<Library /></>;
  if (path.startsWith('/editor/')) return <Editor key={path} />;
  return <Landing />;
}

function StudioNav() {
  const path = usePathname();
  return <nav aria-label="SlideAI" className="mx-auto mt-2 flex max-w-6xl flex-wrap gap-2 px-4 sm:px-6">
    {[['/', 'Генератор'], ['/create', 'Настройки'], ['/library', 'Мои презентации']].map(([target, name]) => (
      <Link key={target} href={target} aria-current={path === target ? 'page' : undefined}
        className="slideai-tab rounded-xl border px-4 py-2 text-sm font-bold">{name}</Link>
    ))}
  </nav>;
}

function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    auth.ready.then(() => setUser(auth.currentUser));
    const onAuth = () => setUser(auth.currentUser);
    window.addEventListener('ashyq:auth-ready', onAuth);
    return () => window.removeEventListener('ashyq:auth-ready', onAuth);
  }, []);
  if (user === undefined) return <p role="status" className="mx-auto max-w-5xl px-5 py-14">Загрузка SlideAI…</p>;
  if (!user) return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-16">
      <section className="slideai-welcome rounded-[2rem] border px-8 py-12 sm:p-16">
        <img className="mb-5 h-14 w-14 object-contain" src="/assets/logo-book.png" alt="AshyqLab" />
        <h1 className="mb-4 text-4xl font-black tracking-tight sm:text-5xl">Презентации с ИИ</h1>
        <p className="mb-6 max-w-xl text-base text-slate-600">Создавайте и редактируйте слайды 16:9 на казахском, русском и английском. Готовые работы сохраняются в вашем кабинете и экспортируются в PowerPoint и PDF.</p>
        <button id="btn-generate" type="button" onClick={() => auth.requireAuth()}
          className="rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-600">Войти и создать презентацию</button>
      </section>
    </main>
  );
  return <RouterProvider>
    <PresentationProvider key={user.id} ownerId={user.id}>
      <StudioNav />
      <main><Routes isAdmin={user.isAdmin} /></main>
    </PresentationProvider>
  </RouterProvider>;
}

createRoot(document.querySelector('#slideai-root')!).render(<App />);
