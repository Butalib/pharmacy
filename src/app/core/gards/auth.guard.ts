import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../service/auth.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  if (await auth.sessionIsOpen()) return true;
  return inject(Router).createUrlTree(['/login']);
};
