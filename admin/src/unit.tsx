import { useRef, useSyncExternalStore } from 'react';
import { inchesOf, setUnit, toInch, toMm, unit, type Unit } from '@honeypackers/box-core/units';
import type { BoxSpec } from '@honeypackers/box-core/types';
import { NumInput, Segmented } from './ui';

const subscribe = (f: () => void) => {
  window.addEventListener('unit-change', f);
  return () => window.removeEventListener('unit-change', f);
};
/** The chosen unit; App's Shell uses it too, so every page is drawn again when it changes. */
export const useUnit = (): Unit => useSyncExternalStore(subscribe, unit);

/** The inch / mm switch (inch to start with, remembered on this device, same choice as the website). */
export function UnitSwitch() {
  const u = useUnit();
  return (
    <div role="group" aria-label="Show sizes in">
      <Segmented<Unit> value={u} onChange={setUnit} options={[{ value: 'in', label: 'inch' }, { value: 'mm', label: 'mm' }]} />
    </div>
  );
}

/** A length kept in mm, shown and typed in the chosen unit. `inch` = the known inch value, when the box has one. */
export function SizeInput({ value, inch, onValue, ...rest }: { value: number; inch?: number; onValue: (mm: number, typedInch?: number) => void; 'aria-label'?: string }) {
  const u = useUnit();
  // what was typed stays as typed ("3.25"), although it is kept as whole mm
  const typed = useRef<{ mm: number; inch: number } | null>(null);
  if (u === 'mm') return <NumInput key="mm" {...rest} value={value} onValue={(v) => onValue(v)} suffix="mm" />;
  const shown = typed.current?.mm === value ? typed.current.inch : inch ?? toInch(value);
  return (
    <NumInput
      key="in"
      {...rest}
      value={shown}
      suffix="inch"
      onValue={(v) => {
        typed.current = { mm: toMm(v), inch: v };
        onValue(toMm(v), v);
      }}
    />
  );
}

type Side = 'length' | 'width' | 'height';
const SIDES: Side[] = ['length', 'width', 'height'];
type Sized = Pick<BoxSpec, Side | 'inch'>;
/** Set one side; sizes typed in inches are remembered as typed, typing mm forgets them. */
export function withSide<T extends Sized>(s: T, side: Side, mm: number, typedInch?: number): T {
  const inch = typedInch == null ? undefined : (inchesOf(s).map((v, i) => (SIDES[i] === side ? typedInch : v)) as [number, number, number]);
  return { ...s, [side]: mm, inch };
}
