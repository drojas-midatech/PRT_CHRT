import { describe, expect, it } from 'vitest';
import { addSimVehicle, createSimulation, releaseSimVehicle } from './simulator.js';

describe('simulador aislado', () => {
  it('repite la misma secuencia con la misma semilla', () => {
    const a = createSimulation(7), b = createSimulation(7);
    for (let i = 0; i < 6; i += 1) { addSimVehicle(a); addSimVehicle(b); }
    expect(a.vehicles).toEqual(b.vehicles);
  });
  it('no requiere conexión y libera solo el vehículo indicado', () => {
    const state = createSimulation(1), first = addSimVehicle(state, true), second = addSimVehicle(state, false);
    releaseSimVehicle(state, first.id);
    expect(state.vehicles.find((v) => v.id === first.id)?.released).toBe(true);
    expect(state.vehicles.find((v) => v.id === second.id)?.released).toBe(false);
  });
});
