export interface HeaderAlert {
  id: string;
  title: string;
  detail: string;
  label: string;
  tone: string;
}

export const headerAlerts: readonly HeaderAlert[] = [];

export const headerEmptyAlerts = 'لا توجد تنبيهات مخزون أو صلاحية حالياً.';
