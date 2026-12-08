/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import ipaddr from 'ipaddr.js';

import { ReduxConstants } from '../typings/ReduxConstants';
import { KNOWN_DOMAINS } from './knownServices';
import { extractMainDomain, getHostname } from './Libs';

const knownDomainOf = (host: string): string | undefined =>
  KNOWN_DOMAINS.find((d) => host === d || host.endsWith(`.${d}`));

const expressionsFor = (domain: string): string[] =>
  ipaddr.isValid(domain) || !domain.includes('.')
    ? [domain]
    : [domain, `*.${domain}`];

/** Rows are whitelist expressions, exactly as they will be stored. */
export function buildPickerRows(
  cookieDomains: string[],
  tabUrls: string[],
): { open: string[]; known: string[]; other: string[] } {
  const seen = new Set<string>();
  const unseenDomains = (hosts: string[]): string[] => {
    const domains: string[] = [];
    for (const host of hosts) {
      // Cleanup matches hosts without "www.", as getHostname returns them.
      const bare = host
        .replace(/^\./, '')
        .replace(/^www[a-z0-9]?\./, '')
        .replace(/^\[|\]$/g, '');
      if (!bare) continue;
      const domain = knownDomainOf(bare) || extractMainDomain(bare);
      if (seen.has(domain)) continue;
      seen.add(domain);
      domains.push(domain);
    }
    return domains.sort((a, b) => a.localeCompare(b));
  };
  const toRows = (domains: string[]): string[] =>
    domains.reduce<string[]>((all, d) => all.concat(expressionsFor(d)), []);

  const open = unseenDomains(
    tabUrls.filter((url) => /^https?:/.test(url)).map(getHostname),
  );
  const rest = unseenDomains(cookieDomains);
  return {
    open: toRows(open),
    known: toRows(rest.filter((d) => knownDomainOf(d))),
    other: toRows(rest.filter((d) => !knownDomainOf(d))),
  };
}

// The wildcard also covers the bare domain, so ticking both is redundant.
export function defaultSelection(rows: string[]): string[] {
  return rows.filter((row) => !rows.includes(`*.${row}`));
}

// A partitioned cookie is listed under its top-level site. A cross-site one is
// kept only if its own domain is whitelisted too.
export function toPickerInput(
  cookies: browser.cookies.Cookie[],
  tabs: browser.tabs.Tab[],
): { cookieDomains: string[]; tabUrls: string[] } {
  return {
    cookieDomains: cookies.map((cookie) => {
      const { partitionKey } = cookie as CookiePropertiesCleanup;
      return partitionKey?.topLevelSite
        ? getHostname(partitionKey.topLevelSite)
        : cookie.domain;
    }),
    tabUrls: tabs.filter((tab) => !tab.incognito).map((tab) => tab.url || ''),
  };
}

// Sent directly and followed by a reload: the store port opened at page load
// is dead once the service worker has idled out, so the page would never hear
// that setup finished.
export async function completeSetupFromPage(
  keep: string[],
  reload: () => void,
): Promise<void> {
  await browser.runtime.sendMessage({
    type: '@@STORE_DISPATCH',
    action: { type: ReduxConstants.COMPLETE_SETUP, payload: { keep } },
  });
  reload();
}

export function filterRows(rows: string[], query: string): string[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => row.toLowerCase().includes(needle));
}
