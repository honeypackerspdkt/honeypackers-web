import { describe, expect, it } from 'vitest';
import { hasSize, lengthsText, mmInText, nameIn, sizeText, toMm } from '../src/lib/units';

const own = { length: 200, width: 155, height: 100, inch: [8, 6, 4] as [number, number, number] };
const plain = { length: 300, width: 200, height: 150 };

describe('mm / inch switch', () => {
  it('uses the box’s own inch size, else converts', () => {
    expect(sizeText(own, ' × ', 'in')).toBe('8 × 6 × 4 inch');
    expect(sizeText(own, ' × ', 'mm')).toBe('200 × 155 × 100 mm');
    expect(sizeText(plain, '×', 'in')).toBe('11.8×7.9×5.9 inch');
    expect(lengthsText([760, 275], 'in')).toBe('29.9 × 10.8 inch');
  });
  it('changes the size inside names, both ways, and leaves the rest', () => {
    expect(nameIn('8×6×4 inch e-commerce box, white, 5 ply', own, 'mm')).toBe('200×155×100 mm e-commerce box, white, 5 ply');
    expect(nameIn('3 ply box 300×200×150 mm (pack of 25)', plain, 'in')).toBe('3 ply box 11.8×7.9×5.9 inch (pack of 25)');
    expect(nameIn('7×4×3.5 inch box', { length: 180, width: 100, height: 90, inch: [7, 4, 3.5] }, 'in')).toBe('7×4×3.5 inch box');
    expect(nameIn('Box 250×200×150 mm special', plain, 'in')).toBe('Box 250×200×150 mm special');
    expect(nameIn('A3 photo frame box', own, 'in')).toBe('A3 photo frame box');
    expect(nameIn('Delivery (Pudukkottai)', undefined, 'in')).toBe('Delivery (Pudukkottai)');
    expect([hasSize('4×4×4 inch box'), hasSize('5 kg box')]).toEqual([true, false]);
  });
  it('converts sentences and typed inches', () => {
    expect(mmInText('Each side must be at least 50 mm.', 'in')).toBe('Each side must be at least 2 inch.');
    expect(mmInText('Each side must be at least 50 mm.', 'mm')).toBe('Each side must be at least 50 mm.');
    expect(toMm(8)).toBe(203);
  });
});
