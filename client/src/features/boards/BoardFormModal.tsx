import { Check } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { BOARD_COLORS, cn } from '@/lib/utils';

export interface BoardFormValues {
  title: string;
  description: string;
  color: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: BoardFormValues) => Promise<void>;
  initial?: Partial<BoardFormValues>;
  mode?: 'create' | 'edit';
}

export function BoardFormModal({ open, onClose, onSubmit, initial, mode = 'create' }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(BOARD_COLORS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(initial?.title ?? '');
      setDescription(initial?.description ?? '');
      setColor(initial?.color ?? BOARD_COLORS[Math.floor(Math.random() * 6)]);
    }
  }, [open, initial?.title, initial?.description, initial?.color]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim(), color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Create a board' : 'Board settings'}
      description={mode === 'create' ? 'Boards start with To Do, In Progress, In Review and Done columns.' : undefined}
    >
      <form id="board-form" onSubmit={submit} className="space-y-5">
        <div className="overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-slate-800">
          <div className="h-16 transition-colors" style={{ background: `linear-gradient(135deg, ${color}, ${color}aa)` }} />
          <div className="bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
            {title || 'Untitled board'}
          </div>
        </div>
        <Input label="Board name" placeholder="e.g. Q3 Product Roadmap" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required />
        <Textarea
          label="Description (optional)"
          placeholder="What is this board for?"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
        />
        <div>
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Board colour">
            {BOARD_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110',
                  color === c && 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900',
                )}
                style={{ backgroundColor: c, ['--tw-ring-color' as string]: c }}
              >
                {color === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={!title.trim()}>
            {mode === 'create' ? 'Create board' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
