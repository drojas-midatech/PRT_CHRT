import { describe, expect, it } from 'vitest';
import { chooseLine } from './assignment.js';

const base = (number: number, load: number, active = true, lastAssigned = 0) => ({ id: number, number, load, active, lastAssigned });

describe('chooseLine', () => {
  it('reserva la línea 4 para 4x4', () => {
    expect(chooseLine([base(1, 0), base(4, 99, false)], true)).toBeNull();
  });
  it('usa la línea 4 habilitada para 4x4', () => {
    expect(chooseLine([base(1, 0), base(4, 99, true)], true)?.number).toBe(4);
  });
  it('balancea comunes y desempata por antigüedad y número', () => {
    expect(chooseLine([base(1, 1, true, 8), base(2, 1, true, 4), base(3, 1, true, 4)], false)?.number).toBe(2);
  });
  it('usa la línea 4 para un común cuando no hay líneas 1-3 habilitadas', () => {
    expect(chooseLine([base(1, 0, false), base(4, 8, true)], false)?.number).toBe(4);
  });
});
