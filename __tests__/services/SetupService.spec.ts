/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT
 */

import { initialState } from '../../src/redux/State';
import { returnMatchedExpressionObject } from '../../src/services/Libs';
import {
  buildPickerRows,
  completeSetupFromPage,
  filterRows,
  toPickerInput,
  toExpressions,
} from '../../src/services/SetupService';

const google = { label: 'Google', domains: ['google.com', 'youtube.com'] };

describe('buildPickerRows', () => {
  it('shows a service once, in the open group, with all its domains', () => {
    const rows = buildPickerRows(
      ['.mail.google.com'],
      ['https://youtube.com/'],
    );
    expect(rows).toEqual({ open: [google], known: [], other: [] });
  });

  it('matches a known service on a country second-level domain', () => {
    expect(buildPickerRows(['www.gov.gr'], []).known).toEqual([
      { label: 'gov.gr', domains: ['gov.gr'] },
    ]);
  });

  it('lists only services the browser holds cookies for', () => {
    expect(buildPickerRows([], [])).toEqual({
      open: [],
      known: [],
      other: [],
    });
  });

  it('does not take a lookalike domain for a service', () => {
    const rows = buildPickerRows(['notgoogle.com'], []);
    expect(rows.known).toEqual([]);
    expect(rows.other).toEqual([
      { label: 'notgoogle.com', domains: ['notgoogle.com'] },
    ]);
  });

  it('groups unknown sites by main domain, sorted and without repeats', () => {
    expect(
      buildPickerRows(
        ['.shop.example.co.uk', 'example.co.uk', 'a.com'],
        [],
      ).other,
    ).toEqual([
      { label: 'a.com', domains: ['a.com'] },
      { label: 'example.co.uk', domains: ['example.co.uk'] },
    ]);
  });

  it('ignores tabs that are not web pages', () => {
    expect(
      buildPickerRows([], ['chrome://settings', 'about:blank', 'file:///x'])
        .open,
    ).toEqual([]);
  });
});

describe('toExpressions', () => {
  it('covers subdomains, leaves IPs and localhost alone, removes duplicates', () => {
    expect(
      toExpressions([
        google,
        google,
        { label: '192.168.1.1', domains: ['192.168.1.1'] },
        { label: 'localhost', domains: ['localhost'] },
      ]),
    ).toEqual(['*.google.com', '*.youtube.com', '192.168.1.1', 'localhost']);
  });

  it('produces expressions that match the bare domain and subdomains', () => {
    const state: State = {
      ...initialState,
      lists: {
        default: [
          {
            expression: '*.github.com',
            listType: ListType.WHITE,
            storeId: 'default',
          },
        ],
      },
    };
    for (const host of ['github.com', 'gist.github.com']) {
      expect(returnMatchedExpressionObject(state, 'default', host)).toEqual(
        expect.objectContaining({ expression: '*.github.com' }),
      );
    }
  });
});

describe('toPickerInput', () => {
  const cookie = (domain: string, topLevelSite?: string) =>
    ({
      domain,
      partitionKey: topLevelSite ? { topLevelSite } : undefined,
    } as any);

  it('lists a partitioned cookie under the site that cleanup judges it by', () => {
    expect(
      toPickerInput(
        [cookie('.widget.com', 'https://shop.example'), cookie('.a.com')],
        [],
      ).cookieDomains,
    ).toEqual(['shop.example', '.a.com']);
  });

  it('leaves private tabs out', () => {
    expect(
      toPickerInput(
        [],
        [
          { url: 'https://secret.com/', incognito: true } as browser.tabs.Tab,
          { url: 'https://a.com/', incognito: false } as browser.tabs.Tab,
        ],
      ).tabUrls,
    ).toEqual(['https://a.com/']);
  });
});

describe('completeSetupFromPage', () => {
  it('reloads the page only after the background has applied the choice', async () => {
    const calls: string[] = [];
    global.browser.runtime.sendMessage.mockImplementation(async (m: any) => {
      await Promise.resolve();
      calls.push(`${m.action.type} ${m.action.payload.keep}`);
    });

    await completeSetupFromPage(['*.a.com'], () => calls.push('reload'));

    expect(calls).toEqual(['COMPLETE_SETUP *.a.com', 'reload']);
  });
});

describe('filterRows', () => {
  const rows = [
    { label: 'a-shop.com', domains: ['a-shop.com'] },
    { label: 'news.org', domains: ['news.org'] },
  ];

  it('shows every row until something is typed', () => {
    expect(filterRows(rows, '  ')).toEqual(rows);
  });

  it('narrows by label, ignoring case and surrounding spaces', () => {
    expect(filterRows(rows, ' SHOP ')).toEqual([rows[0]]);
  });
});
