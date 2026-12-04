import { describe, expect, it } from 'vitest';
import { respell, syllableErrors } from './viet.mjs';

describe('Vietnamese spelling checker', () => {
  it('accepts correct words', () => {
    for (const s of ['người', 'nước', 'khỏe', 'thủy', 'giêng', 'quýt', 'nghỉ', 'được', 'Việt', 'học']) expect(syllableErrors(s)).toEqual([]);
  });
  it('rejects typos and wrong tones', () => {
    expect(syllableErrors('hoc').length).toBeGreaterThan(0); // -c needs sắc/nặng
    expect(syllableErrors('ngi').length).toBeGreaterThan(0); // must be nghi
    expect(syllableErrors('cin').length).toBeGreaterThan(0); // must be kin
    expect(syllableErrors('mũôn').length).toBeGreaterThan(0);
  });
  it('gives an English-friendly pronunciation', () => {
    expect(respell('xin chào')).toBe('seen chow');
  });
});
