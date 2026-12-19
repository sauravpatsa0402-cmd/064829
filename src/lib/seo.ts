import type { SeoRouteConfig } from '../types/formready';

function setMetaTag(selector: string, attribute: string, key: string, content: string) {
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function applyRouteSeo(route: SeoRouteConfig) {
  document.title = route.pageTitle;
  setMetaTag('meta[name="description"]', 'name', 'description', route.metaDescription);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', route.pageTitle);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', route.metaDescription);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', route.pageTitle);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', route.metaDescription);

  const canonicalUrl = `${window.location.origin}${route.path}`;
  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

  // Update Schema.org JSON-LD with WebApplication + FAQPage when FAQs exist
  const schemaNodes: Record<string, unknown>[] = [
    {
      '@type': 'WebApplication',
      name: 'SarkariResize',
      url: canonicalUrl,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      description: route.metaDescription,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
    },
  ];

  if (route.faqs.length > 0) {
    schemaNodes.push({
      '@type': 'FAQPage',
      mainEntity: route.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  let script = document.getElementById('sarkariresize-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'sarkariresize-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': schemaNodes,
  });
}
