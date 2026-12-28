import { createContext, useContext } from 'react';
import type { Item, Appliance } from '@/data/items';
import { getItemImage } from '@/assets/items';

export interface PreviewStat {
  label: string;
  value: string;
  color?: string; // Tailwind color class or hex
}

export interface PreviewData {
  name: string;
  description: string;
  category?: string;
  stats?: PreviewStat[];
  tags?: string[]; // e.g., "Durable", "Stealable", "Appliance", "Consumable"
  effect?: string; // Short effect summary like "+25 Food" or "+10 DEF"
  itemId?: string;
  imageUrl?: string; // Optional item image
}

export interface ItemPreviewContextValue {
  preview: PreviewData | null;
  setPreview: (data: PreviewData | null) => void;
}

export const ItemPreviewContext = createContext<ItemPreviewContextValue>({
  preview: null,
  setPreview: () => {},
});

export function useItemPreview() {
  return useContext(ItemPreviewContext);
}

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food',
  clothing: 'Clothing',
  appliance: 'Appliance',
  luxury: 'Luxury',
  weapon: 'Weapon',
  armor: 'Armor',
  shield: 'Shield',
  magic: 'Magic Item',
  education: 'Scholar Item',
};

/** Build PreviewData from an Item object */
export function itemToPreview(item: Item): PreviewData {
  const stats: PreviewStat[] = [];
  const tags: string[] = [];
  const effectParts: string[] = [];

  if (item.effect) {
    const val = item.effect.value;
    const type = item.effect.type;
    if (type === 'food') effectParts.push(`+${val} Food`);
    else if (type === 'health') effectParts.push(`+${val} Health`);
    else if (type === 'happiness') effectParts.push(`+${val} Happiness`);
    else if (type === 'clothing') effectParts.push(`+${val} Clothing`);
    else if (type === 'relaxation') effectParts.push(`+${val} Relaxation`);
  }

  if (item.equipStats) {
    if (item.equipStats.attack) {
      stats.push({ label: 'Attack', value: `+${item.equipStats.attack}`, color: '#c44' });
    }
    if (item.equipStats.defense) {
      stats.push({ label: 'Defense', value: `+${item.equipStats.defense}`, color: '#44c' });
    }
    if (item.equipStats.blockChance) {
      stats.push({ label: 'Block', value: `${Math.round(item.equipStats.blockChance * 100)}%`, color: '#a90' });
    }
  }

  if (item.isFreshFood && item.freshFoodUnits) {
    stats.push({ label: 'Storage', value: `${item.freshFoodUnits} units` });
  }

  if (item.requiresFloorCleared) {
    stats.push({ label: 'Requires', value: `Floor ${item.requiresFloorCleared} cleared`, color: '#8b4a4a' });
  }

  if (item.isFreshFood) tags.push('Fresh Food');
  else if (item.category === 'food') tags.push('Consumable');
  if (item.isDurable) tags.push('Durable');
  if (item.isAppliance) tags.push('Appliance');
  if (item.isDurable && !item.isUnstealable) tags.push('Stealable');
  if (item.isUnstealable) tags.push('Unstealable');
  if (item.equipSlot) tags.push('Equipment');
  if (item.isLotteryTicket) tags.push('Lottery');
  if (item.isTicket) tags.push('Ticket');
  if (item.givesPerTurnBonus) effectParts.push('+3 Food/turn');
  if (item.canGenerateIncome) effectParts.push('Income generation');

  return {
    name: item.name,
    description: item.description,
    category: CATEGORY_LABELS[item.category] || item.category,
    stats: stats.length > 0 ? stats : undefined,
    tags: tags.length > 0 ? tags : undefined,
    effect: effectParts.length > 0 ? effectParts.join(' | ') : undefined,
    itemId: item.id,
    imageUrl: getItemImage(item.id),
  };
}

/** Build PreviewData from an Appliance object */
export function applianceToPreview(appliance: Appliance, source: 'enchanter' | 'market'): PreviewData {
  const stats: PreviewStat[] = [];
  const tags: string[] = ['Appliance', 'Durable', 'Stealable'];
  const effectParts: string[] = [];

  const happiness = source === 'enchanter' ? appliance.happinessEnchanter : appliance.happinessMarket;
  if (happiness > 0) {
    effectParts.push(`+${happiness} Happiness`);
  }
  if (appliance.givesPerTurnBonus) {
    effectParts.push('+3 Food/turn');
  }
  if (appliance.canGenerateIncome) {
    effectParts.push('Random income');
  }

  const breakChance = source === 'enchanter' ? '1/51 (~2%)' : '1/36 (~3%)';
  stats.push({ label: 'Break chance', value: breakChance, color: '#8b4a4a' });
  stats.push({ label: 'Source', value: source === 'enchanter' ? 'Enchanter' : 'Market' });

  return {
    name: appliance.name,
    description: appliance.description,
    category: 'Appliance',
    stats,
    tags,
    effect: effectParts.length > 0 ? effectParts.join(' | ') : undefined,
    itemId: appliance.id,
    imageUrl: getItemImage(appliance.id),
  };
}
