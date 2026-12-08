/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT
 */

import { initialState } from '../../src/redux/State';
import { returnMatchedExpressionObject } from '../../src/services/Libs';
import {
  buildPickerRows,
  completeSetupFromPage,
  defaultSelection,
  filterRows,
  toPickerInput,
} from '../../src/services/SetupService';

describe('buildPickerRows', () => {
  it('offers each domain bare and with subdomains', () => {
    expect(buildPickerRows(['.mail.google.com'], []).known).toEqual([
      'google.com',
      '*.google.com',
    ]);
  });

  it('keeps the domains of one company apart', () => {
    expect(
      buildPickerRows(['google.com'], ['https://www.youtube.com/']),
    ).toEqual({
      open: ['youtube.com', '*.youtube.com'],
      known: ['google.com', '*.google.com'],
      other: [],
    });
  });

  it('matches a known service on a country second-level domain', () => {
    expect(buildPickerRows(['www.gov.gr'], []).known).toEqual([
      'gov.gr',
      '*.gov.gr',
    ]);
  });

  it('lists only sites the browser holds cookies for or has open', () => {
    expect(buildPickerRows([], [])).toEqual({
      open: [],
      known: [],
      other: [],
    });
  });

  it('does not take a lookalike domain for a known service', () => {
    const found = buildPickerRows(['notgoogle.com'], []);
    expect(found.known).toEqual([]);
    expect(found.other).toEqual(['notgoogle.com', '*.notgoogle.com']);
  });

  it('groups unknown sites by main domain, sorted and without repeats', () => {
    expect(
      buildPickerRows(['.shop.example.co.uk', 'example.co.uk', 'a.com'], [])
        .other,
    ).toEqual(['a.com', '*.a.com', 'example.co.uk', '*.example.co.uk']);
  });

  it('drops the www prefix that cleanup also ignores', () => {
    expect(buildPickerRows(['www.ft.com', '.www2.hp.com'], []).other).toEqual([
      'ft.com',
      '*.ft.com',
      'hp.com',
      '*.hp.com',
    ]);
  });

  it('lists an IPv6 address once, without the brackets', () => {
    expect(buildPickerRows(['[::1]', '::1'], []).other).toEqual(['::1']);
  });

  it('offers no wildcard for an IP address or localhost', () => {
    expect(buildPickerRows(['192.168.1.1', 'localhost'], []).other).toEqual([
      '192.168.1.1',
      'localhost',
    ]);
  });

  it('ignores tabs that are not web pages', () => {
    expect(
      buildPickerRows([], ['chrome://settings', 'about:blank', 'file:///x'])
        .open,
    ).toEqual([]);
  });
});

describe('picker expressions', () => {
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
  const entries = ['a-shop.com', '*.a-shop.com', 'news.org'];

  it('shows every row until something is typed', () => {
    expect(filterRows(entries, '  ')).toEqual(entries);
  });

  it('narrows the list, ignoring case and surrounding spaces', () => {
    expect(filterRows(entries, ' SHOP ')).toEqual([
      'a-shop.com',
      '*.a-shop.com',
    ]);
  });
});

describe('defaultSelection', () => {
  it('ticks only the wildcard where there is one', () => {
    expect(
      defaultSelection(['a.com', '*.a.com', 'localhost', '192.168.1.1']),
    ).toEqual(['*.a.com', 'localhost', '192.168.1.1']);
  });
});
