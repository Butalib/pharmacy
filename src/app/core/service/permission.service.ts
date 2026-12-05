import { Service, inject } from '@angular/core';
import {
  DEFAULT_EMPLOYEE_PERMISSIONS,
  OWNER_PERMISSIONS,
  PharmacyPermissionKey,
  PharmacyPermissions,
} from '../models/auth/permissions';
import { CashierLimits } from '../models/pos/sale';
import { AuthService } from './auth.service';

@Service()
export class PermissionService {
  private readonly auth = inject(AuthService);

  permissions(): PharmacyPermissions {
    if (this.auth.isOwner()) return OWNER_PERMISSIONS;
    return DEFAULT_EMPLOYEE_PERMISSIONS;
  }

  can(key: PharmacyPermissionKey): boolean {
    return Boolean(this.permissions()[key]);
  }

  cashierLimits(): CashierLimits {
    const perms = this.permissions();
    return {
      maxItemDiscountPct: perms.maxItemDiscountPct,
      maxInvoiceDiscountPct: perms.maxInvoiceDiscountPct,
    };
  }
}
