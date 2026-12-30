import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { seoCopy, ServicePage } from '../data/servicios-data';
import { CLINIC_FACEBOOK, CLINIC_INSTAGRAM } from './clinic-defaults';
import { LEGAL_PAGES, LegalPage } from '../data/legal-pages';

const SITE_URL = 'https://serviciosmedicosrise.com';
const OG_IMAGE = `${SITE_URL}/og-consultorio-rise.png`;
const OG_IMAGE_ALT = 'Servicios Médicos RISE, consultorio médico en Hermosillo';
const OG_WIDTH = '1200';
const OG_HEIGHT = '630';

const SECTION_ALIASES = new Set(['/experiencia', '/agenda', '/contacto']);

export interface RouteSeo {
  title: string;
  description?: string;
  canonicalPath?: string | null;
  jsonLd?: unknown[];
  noindex?: boolean;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  updateForPath(path: string): void {
    const cleanPath = path.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
    const service = seoCopy.pages.find((page) => page.slug === cleanPath);
    const legal = LEGAL_PAGES.find((page) => page.path === cleanPath);
    const routeSeo = cleanPath === '/admin' || cleanPath.startsWith('/admin/')
      ? {
          title: 'Administración | Servicios Médicos RISE',
          noindex: true,
          canonicalPath: null,
        }
      : SECTION_ALIASES.has(cleanPath)
        ? this.sectionSeo()
        : legal
          ? this.legalSeo(legal)
          : service
            ? this.serviceSeo(service)
            : cleanPath === '/servicios'
              ? this.hubSeo()
              : this.homeSeo(cleanPath === '/');

    this.set(routeSeo);
  }

  set(routeSeo: RouteSeo): void {
    this.title.setTitle(routeSeo.title);
    this.updateMeta('robots', routeSeo.noindex ? 'noindex, nofollow' : 'index, follow');

    if (routeSeo.noindex && routeSeo.canonicalPath == null) {
      this.removeCanonical();
      this.removeMetaName('description');
      this.removeMetaName('google-site-verification');
      this.removeMetaName('twitter:card');
      this.removeMetaName('twitter:title');
      this.removeMetaName('twitter:description');
      this.removeMetaName('twitter:image');
      for (const property of [
        'og:type',
        'og:locale',
        'og:site_name',
        'og:title',
        'og:description',
        'og:url',
        'og:image',
        'og:image:width',
        'og:image:height',
        'og:image:alt',
      ]) {
        this.removeMetaProperty(property);
      }
      this.setJsonLd([]);
      return;
    }

    this.updateMeta('description', routeSeo.description ?? '');
    this.updateProperty('og:type', 'website');
    this.updateProperty('og:locale', 'es_MX');
    this.updateProperty('og:site_name', 'Servicios Médicos RISE');
    this.updateProperty('og:title', routeSeo.title);
    this.updateProperty('og:description', routeSeo.description ?? '');
    this.updateProperty('og:url', `${SITE_URL}${routeSeo.canonicalPath === '/' ? '/' : routeSeo.canonicalPath}`);
    this.updateProperty('og:image', OG_IMAGE);
    this.updateProperty('og:image:width', OG_WIDTH);
    this.updateProperty('og:image:height', OG_HEIGHT);
    this.updateProperty('og:image:alt', OG_IMAGE_ALT);
    this.updateMeta('twitter:card', 'summary_large_image');
    this.updateMeta('twitter:title', routeSeo.title);
    this.updateMeta('twitter:description', routeSeo.description ?? '');
    this.updateMeta('twitter:image', OG_IMAGE);
    this.setCanonical(routeSeo.canonicalPath ?? '/');
    this.setJsonLd(routeSeo.jsonLd ?? []);
  }

  private homeSeo(isHome: boolean): RouteSeo {
    return {
      title: seoCopy.home.title,
      description: seoCopy.home.meta,
      canonicalPath: isHome ? '/' : '/',
      jsonLd: isHome
        ? [{ ...seoCopy.home.jsonld_medicalclinic, sameAs: [CLINIC_FACEBOOK, CLINIC_INSTAGRAM] }]
        : [],
    };
  }

  private sectionSeo(): RouteSeo {
    return {
      title: seoCopy.home.title,
      description: seoCopy.home.meta,
      canonicalPath: '/',
      noindex: true,
      jsonLd: [],
    };
  }

  private hubSeo(): RouteSeo {
    return {
      title: seoCopy.hub.title,
      description: seoCopy.hub.meta,
      canonicalPath: '/servicios',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Servicios', item: `${SITE_URL}/servicios` },
          ],
        },
        this.servicesItemListJsonLd(),
      ],
    };
  }

  private servicesItemListJsonLd() {
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: seoCopy.pages.map((page, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: page.name,
        url: `${SITE_URL}${page.slug}`,
      })),
    };
  }

  private legalSeo(page: LegalPage): RouteSeo {
    return {
      title: page.title,
      description: page.description,
      canonicalPath: page.path,
    };
  }

  private serviceSeo(page: ServicePage): RouteSeo {
    return {
      title: page.title,
      description: page.meta,
      canonicalPath: page.slug,
      jsonLd: [this.faqJsonLd(page), this.breadcrumbJsonLd(page), this.serviceJsonLd(page)],
    };
  }

  private faqJsonLd(page: ServicePage) {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    };
  }

  private serviceJsonLd(page: ServicePage) {
    const schema = page.service_schema;
    return {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: page.name,
      description: schema?.description ?? `${page.name} en el consultorio Servicios Médicos RISE, Hermosillo`,
      url: `${SITE_URL}${page.slug}`,
      ...(schema && { serviceType: schema.serviceType, alternateName: schema.alternateName }),
      areaServed: { '@type': 'City', name: 'Hermosillo' },
      provider: { '@id': `${SITE_URL}/#clinica` },
    };
  }

  private breadcrumbJsonLd(page: ServicePage) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Servicios', item: `${SITE_URL}/servicios` },
        { '@type': 'ListItem', position: 3, name: page.name, item: `${SITE_URL}${page.slug}` },
      ],
    };
  }

  private updateMeta(name: string, content: string): void {
    this.meta.updateTag({ name, content }, `name='${name}'`);
  }

  private updateProperty(property: string, content: string): void {
    this.meta.updateTag({ property, content }, `property='${property}'`);
  }

  private removeMetaName(name: string): void {
    this.meta.removeTag(`name='${name}'`);
  }

  private removeMetaProperty(property: string): void {
    this.meta.removeTag(`property='${property}'`);
  }

  private setCanonical(path: string): void {
    const canonical = `${SITE_URL}${path === '/' ? '/' : path}`;
    const links = Array.from(this.document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'));
    const link = links[0] ?? this.document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', canonical);
    if (!link.parentNode) this.document.head.appendChild(link);
    for (const duplicate of links.slice(1)) duplicate.remove();
  }

  private removeCanonical(): void {
    this.document.head
      .querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')
      .forEach((link) => link.remove());
  }

  private setJsonLd(values: unknown[]): void {
    this.document.head.querySelectorAll('script[data-rise-jsonld]').forEach((script) => script.remove());
    for (const value of values) {
      const script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-rise-jsonld', 'true');
      script.textContent = JSON.stringify(value);
      this.document.head.appendChild(script);
    }
  }
}
