import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { ClarityService } from '../core/clarity.service';

export const clarityFreeGuard: CanActivateFn = (_route, state) =>
  inject(ClarityService).leaveForAdmin(state.url)
    ? // Stays pending so the admin never renders while the browser loads the new document.
      new Promise<boolean>(() => {})
    : true;
