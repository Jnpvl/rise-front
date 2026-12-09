import { RenderMode, ServerRoute } from '@angular/ssr';
import { seoCopy } from './data/servicios-data';

const prerenderedServiceSlugs = seoCopy.pages.map((page) => page.slug.replace(/^\/servicios\//, ''));

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'servicios', renderMode: RenderMode.Prerender },
  {
    path: 'servicios/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return prerenderedServiceSlugs.map((slug) => ({ slug }));
    },
  },
  { path: 'experiencia', renderMode: RenderMode.Prerender },
  { path: 'agenda', renderMode: RenderMode.Prerender },
  { path: 'contacto', renderMode: RenderMode.Prerender },
  { path: 'aviso-de-privacidad', renderMode: RenderMode.Prerender },
  { path: 'terminos', renderMode: RenderMode.Prerender },
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Client },
];
