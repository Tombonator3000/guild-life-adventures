import type { LocationId } from '@/types/game.types';

/**
 * 3D presentation data for the canonical Guildholm ring.
 *
 * The 2D board remains the rules authority. These positions are presentation
 * coordinates only; movement cost is still derived from BOARD_PATH/getPath.
 */
export interface Board3DLocation {
  id: LocationId;
  name: string;
  shortName: string;
  backgroundUrl: string;
  x: number;
  z: number;
  color: string;
  accent: string;
  action: string;
  actionCost: number;
  actionResult: string;
}

const BOARD_3D_LOCATION_DEFINITIONS: Omit<Board3DLocation, 'backgroundUrl'>[] = [
  { id: 'noble-heights', name: 'Noble Heights', shortName: 'Noble Heights', x: -10.5, z: -6.8, color: '#b9c5d1', accent: '#b45f3c', action: 'Rest at home', actionCost: 1, actionResult: '+1 happiness' },
  { id: 'graveyard', name: 'The Graveyard', shortName: 'Graveyard', x: -11.4, z: -2.2, color: '#657180', accent: '#9aa5b5', action: 'Pray at the chapel', actionCost: 1, actionResult: '+1 calm' },
  { id: 'general-store', name: 'General Store', shortName: 'General Store', x: -10.2, z: 2.5, color: '#c48a55', accent: '#70462d', action: 'Buy supplies', actionCost: 1, actionResult: 'Supplies stocked' },
  { id: 'bank', name: 'Guildholm Bank', shortName: 'Bank', x: -10.5, z: 7.2, color: '#9da8af', accent: '#d2a946', action: 'Check balance', actionCost: 1, actionResult: 'Security +1' },
  { id: 'forge', name: 'The Forge', shortName: 'Forge', x: -7.0, z: 9.8, color: '#a85e3d', accent: '#f0a33d', action: 'Work a shift', actionCost: 2, actionResult: '+35 gold' },
  { id: 'guild-hall', name: 'Guild Hall', shortName: 'Guild Hall', x: -2.6, z: 10.1, color: '#7d6a55', accent: '#d4a537', action: 'Take work', actionCost: 2, actionResult: '+45 gold' },
  { id: 'cave', name: 'The Cave', shortName: 'Cave', x: 1.4, z: 10.1, color: '#59616e', accent: '#72b3bd', action: 'Explore the cave', actionCost: 3, actionResult: '+30 gold · -8 health' },
  { id: 'academy', name: 'The Academy', shortName: 'Academy', x: 5.6, z: 9.7, color: '#8797ae', accent: '#4d76ae', action: 'Study', actionCost: 3, actionResult: '+1 education' },
  { id: 'enchanter', name: "Enchanter's Workshop", shortName: 'Enchanter', x: 9.3, z: 7.3, color: '#665d91', accent: '#b16bff', action: 'Channel arcana', actionCost: 2, actionResult: '+1 arcane glow' },
  { id: 'armory', name: 'The Armory', shortName: 'Armory', x: 10.8, z: 3.6, color: '#6d757b', accent: '#d3a34a', action: 'Test gear', actionCost: 1, actionResult: 'Battle-ready' },
  { id: 'rusty-tankard', name: 'The Rusty Tankard', shortName: 'Tankard', x: 10.6, z: -0.9, color: '#9a5b38', accent: '#e2a351', action: 'Toast the town', actionCost: 1, actionResult: '+2 happiness' },
  { id: 'shadow-market', name: 'Shadow Market', shortName: 'Shadow Market', x: 9.0, z: -5.4, color: '#343f4d', accent: '#9d67b8', action: 'Browse wares', actionCost: 1, actionResult: 'A dubious bargain' },
  { id: 'fence', name: 'The Fence', shortName: 'Fence', x: 5.0, z: -7.0, color: '#8a6a54', accent: '#c48d4b', action: 'Appraise a find', actionCost: 1, actionResult: '+1 renown' },
  { id: 'slums', name: 'The Slums', shortName: 'Slums', x: 0.0, z: -7.2, color: '#756150', accent: '#b47b4c', action: 'Rest at home', actionCost: 1, actionResult: '+3 health' },
  { id: 'landlord', name: "Landlord's Office", shortName: 'Landlord', x: -5.2, z: -7.0, color: '#96765a', accent: '#d4a537', action: 'Pay rent', actionCost: 1, actionResult: 'Shelter secured' },
];

export const BOARD_3D_LOCATIONS: Board3DLocation[] = BOARD_3D_LOCATION_DEFINITIONS.map((location) => ({
  ...location,
  backgroundUrl: `${import.meta.env.BASE_URL}board3d/backgrounds/${location.id}.jpg`,
}));

export const BOARD_3D_BY_ID = Object.fromEntries(
  BOARD_3D_LOCATIONS.map((location) => [location.id, location]),
) as Record<LocationId, Board3DLocation>;

export const BOARD_3D_PATH_IDS = BOARD_3D_LOCATIONS.map((location) => location.id);
