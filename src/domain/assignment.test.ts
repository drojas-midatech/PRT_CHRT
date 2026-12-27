import { describe, expect, it } from 'vitest';
import { chooseLine } from './assignment.js';

const base = (number: number, load: number, active = true, lastAssigned = 0) => ({ id: number, number, load, active, lastAssigned });

describe('chooseLine', () => {
  it('mantiene 4x4 en línea 4 aun en contingencia', () => {
    expect(chooseLine([base(1, 0), base(4, 99, false)], true)?.number).toBe(4);
  });
  it('usa la línea 4 habilitada para 4x4', () => {
    expect(chooseLine([base(1, 0), base(4, 99, true)], true)?.number).toBe(4);
  });
  it('balancea comunes y desempata por antigüedad y número', () => {
    expect(chooseLine([base(1, 1, true, 8), base(2, 1, true, 4), base(3, 1, true, 4)], false)?.number).toBe(2);
  });
  it('permite que un común use la línea 4 y balancea entre las cuatro', () => {
    expect(chooseLine([base(1, 5), base(2, 5), base(3, 5), base(4, 0)], false)?.number).toBe(4);
  });
  it('asigna a una línea deshabilitada como contingencia', () => {
    expect(chooseLine([base(1, 4, false), base(2, 9, false), base(3, 7, false), base(4, 2, false)], false)?.number).toBe(4);
  });
});
