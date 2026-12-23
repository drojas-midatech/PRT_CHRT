import { chooseLine, type Line } from './domain/assignment.js';

export type SimVehicle = { id: number; is4x4: boolean; line: number | null; released: boolean };
export type SimState = { seed: number; paused: boolean; nextId: number; vehicles: SimVehicle[]; active: boolean[] };

export function createSimulation(seed = 1): SimState {
  return { seed: seed >>> 0, paused: false, nextId: 1, vehicles: [], active: [true, true, true, true] };
}

function random(state: SimState): number {
  state.seed = (1664525 * state.seed + 1013904223) >>> 0;
  return state.seed / 0x100000000;
}

export function addSimVehicle(state: SimState, is4x4 = random(state) < 0.25): SimVehicle {
  const lines: Line[] = state.active.map((active, index) => ({ id: index + 1, number: index + 1, active, load: state.vehicles.filter((v) => !v.released && v.line === index + 1).length, lastAssigned: 0 }));
  const line = chooseLine(lines, is4x4);
  const vehicle = { id: state.nextId++, is4x4, line: line?.number ?? null, released: false };
  state.vehicles.push(vehicle);
  return vehicle;
}

export function releaseSimVehicle(state: SimState, id: number): void {
  const vehicle = state.vehicles.find((item) => item.id === id);
  if (vehicle) vehicle.released = true;
}
