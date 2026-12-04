import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Crosshair,
  RotateCcw,
} from 'lucide-react';
import type { CardButtonPosition } from '../types/builder';

export interface CardButtonPositionMeta {
  id: CardButtonPosition;
  label: string;
  shortArrow: string;
}

export const CARD_BUTTON_POSITIONS: CardButtonPositionMeta[] = [
  { id: 'top-left', label: 'Kiri Atas', shortArrow: '↖' },
  { id: 'top-center', label: 'Tengah Atas', shortArrow: '↑' },
  { id: 'top-right', label: 'Kanan Atas', shortArrow: '↗' },
  { id: 'middle-left', label: 'Kiri Tengah', shortArrow: '←' },
  { id: 'middle-center', label: 'Tengah-Tengah', shortArrow: '•' },
  { id: 'middle-right', label: 'Kanan Tengah', shortArrow: '→' },
  { id: 'bottom-left', label: 'Kiri Bawah', shortArrow: '↙' },
  { id: 'bottom-center', label: 'Tengah Bawah', shortArrow: '↓' },
  { id: 'bottom-right', label: 'Kanan Bawah', shortArrow: '↘' },
];

export function resolveCardButtonPositionLabel(pos?: CardButtonPosition): string {
  if (!pos) return 'Bawaan';
  const found = CARD_BUTTON_POSITIONS.find((p) => p.id === pos);
  return found ? `${found.shortArrow} ${found.label}` : 'Bawaan';
}

function PositionArrowIcon({ id, size }: { id: CardButtonPosition; size: number }) {
  const cls = 'shrink-0';
  switch (id) {
    case 'top-left':
      return <ArrowUpLeft style={{ width: size, height: size }} className={cls} />;
    case 'top-center':
      return <ArrowUp style={{ width: size, height: size }} className={cls} />;
    case 'top-right':
      return <ArrowUpRight style={{ width: size, height: size }} className={cls} />;
    case 'middle-left':
      return <ArrowLeft style={{ width: size, height: size }} className={cls} />;
    case 'middle-center':
      return <Crosshair style={{ width: size, height: size }} className={cls} />;
    case 'middle-right':
      return <ArrowRight style={{ width: size, height: size }} className={cls} />;
    case 'bottom-left':
      return <ArrowDownLeft style={{ width: size, height: size }} className={cls} />;
    case 'bottom-center':
      return <ArrowDown style={{ width: size, height: size }} className={cls} />;
    case 'bottom-right':
      return <ArrowDownRight style={{ width: size, height: size }} className={cls} />;
  }
}

interface CardButtonPositionPickerProps {
  value?: CardButtonPosition;
  onChange: (pos: CardButtonPosition) => void;
  onReset?: () => void;
  compact?: boolean;
  label?: string;
}

/**
 * 3x3 directional arrow position picker for placing card icons/buttons
 * cleanly anywhere on a card without covering product visuals.
 */
export function CardButtonPositionPicker({
  value,
  onChange,
  onReset,
  compact = false,
  label = 'Posisi Tombol / Ikon',
}: CardButtonPositionPickerProps) {
  const activeMeta = CARD_BUTTON_POSITIONS.find((p) => p.id === value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`${
            compact ? 'text-[10px]' : 'text-[11px]'
          } font-semibold text-[#51637D]`}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`${
              compact ? 'text-[9.5px] px-1.5 py-0.5' : 'text-[10px] px-1.5 py-0.5'
            } rounded-md font-bold ${
              activeMeta
                ? 'bg-[#ECFDF6] text-[#059669]'
                : 'bg-[#F1F5F9] text-[#64748B]'
            }`}
          >
            {activeMeta ? `${activeMeta.shortArrow} ${activeMeta.label}` : 'Bawaan'}
          </span>
          {value && onReset && (
            <button
              type="button"
              onClick={onReset}
              title="Kembalikan ke posisi bawaan"
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#64748B] hover:text-[#17243D] cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Visual 3x3 card directional grid */}
        <div
          className={`grid grid-cols-3 gap-1 p-1 rounded-lg border border-[#DCE5EF] bg-[#F8FAFC] shrink-0 ${
            compact ? 'w-[106px]' : 'w-[122px]'
          }`}
          role="radiogroup"
          aria-label={label}
        >
          {CARD_BUTTON_POSITIONS.map((pos) => {
            const active = value === pos.id;
            return (
              <button
                key={pos.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={`${pos.label} (${pos.shortArrow})`}
                onClick={() => onChange(pos.id)}
                className={`${
                  compact ? 'h-6' : 'h-7'
                } rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                  active
                    ? 'bg-[#17243D] text-white border-[#17243D] shadow-xs'
                    : 'bg-white text-[#51637D] border-[#E2E8F0] hover:border-[#00C98A] hover:text-[#059669]'
                }`}
              >
                <PositionArrowIcon id={pos.id} size={compact ? 12 : 13} />
              </button>
            );
          })}
        </div>

        {/* Quick preset buttons for the most common placements */}
        <div className="flex-1 min-w-0 grid grid-cols-2 gap-1">
          {(
            [
              { id: 'bottom-left', text: '↙ Kiri Bawah' },
              { id: 'bottom-right', text: '↘ Kanan Bawah' },
              { id: 'top-center', text: '↑ Tengah Atas' },
              { id: 'top-right', text: '↗ Kanan Atas' },
              { id: 'middle-left', text: '← Kiri Tengah' },
              { id: 'bottom-center', text: '↓ Tengah Bawah' },
            ] as const
          ).map((q) => {
            const active = value === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onChange(q.id)}
                className={`${
                  compact ? 'px-1.5 py-1 text-[9.5px]' : 'px-2 py-1 text-[10px]'
                } rounded-md border font-semibold text-left truncate transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ECFDF6] text-[#059669] border-[#00C98A]'
                    : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF] hover:text-[#17243D]'
                }`}
              >
                {q.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
