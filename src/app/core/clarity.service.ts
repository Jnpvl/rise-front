import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

const CLARITY_PROJECT_ID = '100xp25ab5k';
const PRODUCTION_HOSTNAME = 'serviciosmedicosrise.com';
const ADMIN_PATH = /^\/admin(?:[/?#;]|$)/;

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };
type ClarityWindow = Window & { clarity?: ClarityFn };

@Injectable({ providedIn: 'root' })
export class ClarityService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private loaded = false;

  loadForPath(path: string): void {
    if (this.loaded || !this.isBrowser || ADMIN_PATH.test(path)) return;

    const { hostname, pathname } = this.document.location;
    if (hostname !== PRODUCTION_HOSTNAME || ADMIN_PATH.test(pathname)) return;

    this.loaded = true;
    const win = this.document.defaultView as ClarityWindow;
    if (!win.clarity) {
      const queue: ClarityFn = (...args) => {
        (queue.q ??= []).push(args);
      };
      win.clarity = queue;
    }

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
    this.document.head.appendChild(script);
  }

  /**
   * Clarity schedules its own restart after every URL change and `stop` does not cancel it,
   * so the only reliable way to keep it out of the admin is a fresh document.
   * Returns false when Clarity was never loaded and normal navigation can continue.
   */
  leaveForAdmin(url: string): boolean {
    if (!this.loaded) return false;

    (this.document.defaultView as ClarityWindow).clarity?.('stop');
    const { location } = this.document;
    // On back/forward the address bar already points to the admin.
    if (ADMIN_PATH.test(location.pathname)) location.reload();
    else location.assign(url);
    return true;
  }
}
