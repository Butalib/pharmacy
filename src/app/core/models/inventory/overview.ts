import { InventoryCardId } from './filters';
import { InventoryTab } from './copy';

export interface InventoryCard {
  id: InventoryCardId;
  label: string;
  value: string;
  tone: string;
  tab: InventoryTab;
}

export interface ShortageRow {
  id: string;
  name: string;
  code: string;
  level: string;
  tone: string;
}
