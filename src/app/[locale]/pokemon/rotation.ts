// Keep the full album format so changing the rotation never erases owned cards.
export const generationLimit = 2;
export const speciesLimit = 251;
export function inRotation(id: number) {
  return Number.isInteger(id) && id !== 0 && Math.abs(id) <= speciesLimit;
}
