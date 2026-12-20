import { specials } from "@/features/pokemon/appearances";
// Keep the full album format so changing the rotation never erases owned cards.
export const generationLimit = 2;
export const speciesLimit = [0, 151, 251, 386, 493, 649, 721, 809, 905, 1025][
  generationLimit
];
export function inRotation(id: number) {
  const key = Math.abs(id);
  const variant = specials.get(key);
  return variant
    ? variant.generation <= generationLimit
    : Number.isInteger(id) && key > 0 && key <= speciesLimit;
}
