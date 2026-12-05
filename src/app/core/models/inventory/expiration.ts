export type ExpirationBucket = 'all' | 'expired' | 'within_30' | 'within_60' | 'within_90' | 'valid';

export interface ExpirationThresholds {
  d30: number;
  d60: number;
  d90: number;
}

export const defaultExpirationThresholds: ExpirationThresholds = {
  d30: 30,
  d60: 60,
  d90: 90,
};

export interface ExpirationRow {
  productId: string;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  qty: number;
  daysLabel: string;
  daysTone: string;
  supplier: string;
  statusLabel: string;
  statusTone: string;
  rowTone: string;
  expiryTone: string;
}
