import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../service/auth.service';

export const ownerGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!(await auth.sessionIsOpen())) return router.createUrlTree(['/login']);
  if (auth.isOwner()) return true;
  return router.createUrlTree(['/access-denied']);
};
