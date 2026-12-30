// 12 Landings matching the ATRIUM Lift UI Figma layout: B1, G, 1..10
export const LANDINGS_ASCENDING = [
  { code: 'B1', label: 'B1', name: 'Basement', index: 0, braille: [1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0] },
  { code: 'G', label: 'G', name: 'Lobby', index: 1, braille: [1, 1, 1, 1, 0, 0] },
  { code: '1', label: '1', name: 'Floor 1', index: 2, braille: [1, 0, 0, 0, 0, 0] },
  { code: '2', label: '2', name: 'Floor 2', index: 3, braille: [1, 0, 1, 0, 0, 0] },
  { code: '3', label: '3', name: 'Floor 3', index: 4, braille: [1, 1, 0, 0, 0, 0] },
  { code: '4', label: '4', name: 'Floor 4', index: 5, braille: [1, 1, 0, 1, 0, 0] },
  { code: '5', label: '5', name: 'Floor 5', index: 6, braille: [1, 0, 0, 1, 0, 0] },
  { code: '6', label: '6', name: 'Floor 6', index: 7, braille: [1, 1, 1, 0, 0, 0] },
  { code: '7', label: '7', name: 'Floor 7', index: 8, braille: [1, 1, 1, 1, 0, 0] },
  { code: '8', label: '8', name: 'Floor 8', index: 9, braille: [1, 0, 1, 1, 0, 0] },
  { code: '9', label: '9', name: 'Floor 9', index: 10, braille: [0, 1, 1, 0, 0, 0] },
  { code: '10', label: '10', name: 'Floor 10', index: 11, braille: [1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0] },
];

// Exact 3-row x 4-column keypad order from Figma Car Panel
export const KEYPAD_ROWS = [
  ['7', '8', '9', '10'],
  ['3', '4', '5', '6'],
  ['B1', 'G', '1', '2'],
];

export const MAX_PERSONS = 8;
export const MAX_WEIGHT_KG = 630;
export const AVG_PERSON_WEIGHT_KG = 78.75; // 8 persons = 630 KG, 4 persons = 315 KG (50% / 48%)

export function getLanding(code) {
  return LANDINGS_ASCENDING.find((l) => l.code === code) || LANDINGS_ASCENDING[1];
}

export function getLandingDistance(a, b) {
  return Math.abs(getLanding(a).index - getLanding(b).index);
}

/**
 * Collective SCAN elevator scheduling:
 * Given currentFloor, preferredDirection ('UP' | 'DOWN' | 'IDLE'), and queued floor codes,
 * returns stops in exact sequential order:
 * - Going UP: ascending floors > currentFloor first, then descending floors < currentFloor.
 * - Going DOWN: descending floors < currentFloor first, then ascending floors > currentFloor.
 * - IDLE: nearest direction sweep first, then opposite.
 */
export function computeSequentialStops(currentFloor, preferredDirection, selectedFloors) {
  if (!selectedFloors || selectedFloors.length === 0) return [];
  const currIdx = getLanding(currentFloor).index;

  const uniqueObjs = Array.from(new Set(selectedFloors))
    .filter((c) => c !== currentFloor)
    .map(getLanding);

  const above = uniqueObjs.filter((f) => f.index > currIdx).sort((a, b) => a.index - b.index);
  const below = uniqueObjs.filter((f) => f.index < currIdx).sort((a, b) => b.index - a.index);

  if (preferredDirection === 'UP') {
    return [...above.map((f) => f.code), ...below.map((f) => f.code)];
  }
  if (preferredDirection === 'DOWN') {
    return [...below.map((f) => f.code), ...above.map((f) => f.code)];
  }

  if (above.length > 0 && below.length > 0) {
    const distUp = above[0].index - currIdx;
    const distDown = currIdx - below[0].index;
    return distUp <= distDown
      ? [...above.map((f) => f.code), ...below.map((f) => f.code)]
      : [...below.map((f) => f.code), ...above.map((f) => f.code)];
  }
  return [...above.map((f) => f.code), ...below.map((f) => f.code)];
}
