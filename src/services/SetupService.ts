/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import ipaddr from 'ipaddr.js';

import { KNOWN_SERVICES } from './knownServices';
import { extractMainDomain, getHostname } from './Libs';

export type PickerRow = Readonly<{ label: string; domains: string[] }>;

const rowFor = (host: string): PickerRow => {
  const service = KNOWN_SERVICES.find(({ domains }) =>
    domains.some((d) => host === d || host.endsWith(`.${d}`)),
  );
  if (service) return service;
  const domain = extractMainDomain(host);
  return { label: domain, domains: [domain] };
};

const isKnown = (row: PickerRow): boolean =>
  KNOWN_SERVICES.some((service) => service.label === row.label);

export function buildPickerRows(
  cookieDomains: string[],
  tabUrls: string[],
): { open: PickerRow[]; known: PickerRow[]; other: PickerRow[] } {
  const seen = new Set<string>();
  const unseenRows = (hosts: string[]): PickerRow[] => {
    const rows: PickerRow[] = [];
    for (const host of hosts) {
      const bare = host.replace(/^\./, '');
      if (!bare) continue;
      const row = rowFor(bare);
      if (seen.has(row.label)) continue;
      seen.add(row.label);
      rows.push(row);
    }
    return rows.sort((a, b) => a.label.localeCompare(b.label));
  };

  const open = unseenRows(
    tabUrls.filter((url) => /^https?:/.test(url)).map(getHostname),
  );
  const rest = unseenRows(cookieDomains);
  return {
    open,
    known: rest.filter(isKnown),
    other: rest.filter((row) => !isKnown(row)),
  };
}

export function toExpressions(rows: PickerRow[]): string[] {
  const expressions = rows
    .reduce<string[]>((all, row) => all.concat(row.domains), [])
    .map((domain) =>
      ipaddr.isValid(domain.replace(/^\[|\]$/g, '')) || !domain.includes('.')
        ? domain
        : `*.${domain}`,
    );
  return Array.from(new Set(expressions));
}
