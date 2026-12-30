import { DOCUMENT } from '@angular/common';
import { Injector, PLATFORM_ID } from '@angular/core';
import { ClarityService } from './clarity.service';

const PRODUCTION = 'serviciosmedicosrise.com';

function setup(hostname: string, pathname = '/', platform = 'browser') {
  const scripts: { src?: string; async?: boolean }[] = [];
  const location = {
    hostname,
    pathname,
    assign: jasmine.createSpy('assign'),
    reload: jasmine.createSpy('reload'),
  };
  const document = {
    location,
    defaultView: {} as { clarity?: { q?: unknown[][] } },
    createElement: () => ({}),
    head: { appendChild: (script: object) => scripts.push(script) },
  };
  const service = Injector.create({
    providers: [
      { provide: ClarityService, deps: [] },
      { provide: DOCUMENT, useValue: document },
      { provide: PLATFORM_ID, useValue: platform },
    ],
  }).get(ClarityService);
  return { service, scripts, location, document };
}

describe('ClarityService', () => {
  it('loads the tag once on public production pages', () => {
    const { service, scripts } = setup(PRODUCTION);
    service.loadForPath('/');
    service.loadForPath('/servicios');
    expect(scripts).toEqual([
      { async: true, src: 'https://www.clarity.ms/tag/100xp25ab5k' },
    ]);
  });

  for (const hostname of [
    'localhost',
    '127.0.0.1',
    'www.serviciosmedicosrise.com',
    'rise-front.vercel.app',
    'serviciosmedicosrise.com.example.com',
  ]) {
    it(`does not load on ${hostname}`, () => {
      const { service, scripts, document } = setup(hostname);
      service.loadForPath('/');
      expect(scripts).toEqual([]);
      expect(document.defaultView.clarity).toBeUndefined();
    });
  }

  for (const path of ['/admin', '/admin/auth', '/admin?x=1', '/admin/pacientes/1#a']) {
    it(`does not load on ${path}`, () => {
      const { service, scripts } = setup(PRODUCTION, path.split(/[?#]/)[0]);
      service.loadForPath(path);
      expect(scripts).toEqual([]);
    });
  }

  it('does not load while prerendering', () => {
    const { service, scripts } = setup(PRODUCTION, '/', 'server');
    service.loadForPath('/');
    expect(scripts).toEqual([]);
  });

  it('stops Clarity and requests a new document when entering the admin', () => {
    const { service, location, document } = setup(PRODUCTION);
    service.loadForPath('/');
    expect(service.leaveForAdmin('/admin/auth')).toBeTrue();
    expect(document.defaultView.clarity?.q).toEqual([['stop']]);
    expect(location.assign).toHaveBeenCalledOnceWith('/admin/auth');
  });

  it('reloads when the address bar already points to the admin', () => {
    const { service, location } = setup(PRODUCTION);
    service.loadForPath('/');
    location.pathname = '/admin/auth';
    expect(service.leaveForAdmin('/admin/auth')).toBeTrue();
    expect(location.reload).toHaveBeenCalledTimes(1);
    expect(location.assign).not.toHaveBeenCalled();
  });

  it('keeps normal navigation when Clarity was never loaded', () => {
    const { service, location } = setup('localhost');
    service.loadForPath('/');
    expect(service.leaveForAdmin('/admin/auth')).toBeFalse();
    expect(location.assign).not.toHaveBeenCalled();
  });
});
