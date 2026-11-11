import { useEffect, useState } from 'react';
import { Archive, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePresentations } from '@/context/presentation-context';
import { slideFetch } from './client';

type ArchiveStatus = {total: number; remaining: number};

export function ArchivePanel() {
  const {refreshPresentations} = usePresentations();
  const [archive, setArchive] = useState<ArchiveStatus>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');

  async function loadArchive() {
    const response = await slideFetch('/api/archive/status');
    if (response.ok) setArchive(await response.json());
  }

  useEffect(() => {
    loadArchive().catch(() => {});
  }, []);

  async function importDecks() {
    setBusy(true);
    setResult('');
    try {
      const response = await slideFetch('/api/archive/import', {method: 'POST', body: '{}'});
      if (!response.ok) throw new Error();
      const {imported, failed, missingImages} = await response.json();
      setResult([
        `Добавлено презентаций — ${imported}.`,
        failed ? `Не удалось добавить — ${failed}. Импорт можно повторить.` : '',
        missingImages ? `Файлов иллюстраций отсутствовало в архиве — ${missingImages}.` : ''
      ].filter(Boolean).join(' '));
      await Promise.all([loadArchive(), refreshPresentations()]);
    } catch {
      setResult('Не удалось завершить импорт. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  if (!archive?.total) return null;
  return <section className="mx-auto mt-6 max-w-6xl px-4 sm:px-6" aria-labelledby="archive-title">
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 id="archive-title" className="flex items-center gap-2 text-sm font-bold">
          <Archive className="h-4 w-4 text-violet-500" /> Архив SlideAI с этого компьютера
        </h2>
        <p className="text-sm text-muted-foreground">
          {archive.remaining
            ? `В архиве ${archive.total} презентаций. Доступно для переноса в ваш аккаунт — ${archive.remaining}.`
            : `Все ${archive.total} презентаций из архива уже добавлены в ваш аккаунт.`}
        </p>
        {result && <p role="status" className="text-sm">{result}</p>}
      </div>
      {archive.remaining > 0 && <Button variant="outline" onClick={importDecks} disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? 'Переносим презентации…' : 'Импортировать архив'}
      </Button>}
    </div>
  </section>;
}
