/**
 * Copyright (c) 2022 CAD Team (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/graphs/contributors)
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { advanceTo, clear } from 'jest-date-mock';
import { when } from 'jest-when';
import { initialState } from '../../src/redux/State';
import {
  cleanCookies,
  cleanCookiesOperation,
  cleanSiteData,
  clearCookiesForThisDomain,
  clearSiteDataForThisDomain,
  filterSiteData,
  isSafeToClean,
  otherBrowsingDataCleanup,
  prepareCookie,
  removeSiteData,
  returnContainersOfOpenTabDomains,
} from '../../src/services/CleanupService';

jest.requireActual('../../src/services/Libs');
import * as Lib from '../../src/services/Libs';

// This dynamically generates the spies for all functions in Libs
const spyLib: JestSpyObject = global.generateSpies(Lib);

jest.requireActual('../../src/services/CleanupService');
import * as CleanupService from '../../src/services/CleanupService';
import { CADCOOKIENAME } from '../../src/services/Libs';
const spyCleanupService: JestSpyObject = global.generateSpies(CleanupService);

const sampleTab: browser.tabs.Tab = {
  active: true,
  cookieStoreId: 'firefox-default',
  hidden: false,
  highlighted: false,
  incognito: false,
  index: 0,
  isArticle: false,
  isInReaderMode: false,
  lastAccessed: 12345678,
  pinned: false,
  url: 'https://example.com',
  windowId: 1,
};

const wildCardGreyListGoogle: Expression = {
  expression: '*.google.com',
  id: '1',
  listType: ListType.GREY,
  storeId: 'default',
};

const whiteListYoutube: Expression = {
  expression: 'youtube.com',
  cleanSiteData: [SiteDataType.CACHE],
  id: '2',
  listType: ListType.WHITE,
  storeId: 'default',
};

const wildCardGreyFacebook: Expression = {
  expression: '*.facebook.com',
  id: '3',
  listType: ListType.GREY,
  storeId: 'firefox-container-1',
};

const wildCardGreyGit: Expression = {
  expression: 'git*b.com',
  id: '4',
  listType: ListType.GREY,
  storeId: 'default',
};

const whiteListAllExceptTwitter: Expression = {
  expression: '/^((?!twitter[.]com).)+$/',
  id: '5',
  listType: ListType.WHITE,
  storeId: 'default',
};

const greyMessenger: Expression = {
  expression: 'messenger.com',
  cleanSiteData: [SiteDataType.CACHE],
  id: '6',
  listType: ListType.GREY,
  storeId: 'firefox-container-1',
};

const exampleWithCookieName: Expression = {
  cleanAllCookies: false,
  cookieNames: ['in-cookie-names'],
  expression: 'examplewithcookiename.com',
  id: '7',
  listType: ListType.WHITE,
  storeId: 'default',
};

const exampleWithCookieNameCleanAllCookiesTrue: Expression = {
  ...exampleWithCookieName,
  cleanAllCookies: true,
  expression: 'exampleWithCookieNameCleanAllCookiesTrue.com',
  id: '8',
};

const exampleWithCookieNameGrey: Expression = {
  ...exampleWithCookieName,
  id: '9',
  listType: ListType.GREY,
  storeId: 'firefox-container-1',
};

const restartListCleanTest: Expression = {
  expression: 'restart.clean',
  id: '10',
  listType: ListType.GREY,
  storeId: 'default',
  cleanSiteData: [SiteDataType.INDEXEDDB],
};

const restartListCleanTestAll: Expression = {
  expression: 'restart.clean.all',
  id: '11',
  listType: ListType.GREY,
  storeId: 'default',
};

const restartListCleanTestAll2: Expression = {
  expression: 'another.restart.clean.all',
  id: '12',
  listType: ListType.GREY,
  storeId: 'default',
  cleanSiteData: [],
};

const sampleState: State = {
  ...initialState,
  lists: {
    default: [
      wildCardGreyGit,
      wildCardGreyListGoogle,
      whiteListYoutube,
      exampleWithCookieName,
      exampleWithCookieNameCleanAllCookiesTrue,
      restartListCleanTest,
      restartListCleanTestAll,
      restartListCleanTestAll2,
    ],
    'firefox-container-1': [
      wildCardGreyFacebook,
      greyMessenger,
      exampleWithCookieNameGrey,
    ],
  },
};

const mockCookie: CookiePropertiesCleanup = {
  domain: 'test.com',
  hostOnly: true,
  hostname: 'test.com',
  httpOnly: true,
  mainDomain: 'test.com',
  name: 'key',
  path: '/',
  preparedCookieDomain: 'https://test.com/',
  sameSite: 'no_restriction',
  secure: true,
  session: true,
  storeId: 'firefox-default',
  value: 'value',
};

const fileCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: '',
  hostname: 'file:///test/test.html',
  mainDomain: 'file:///test/test.html',
  path: 'file:///test/',
  preparedCookieDomain: 'file:///test/test.html',
};

const googleCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'google.com',
  name: 'NID',
  path: '/',
  secure: true,
};

const youtubeCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'youtube.com',
  name: 'SID',
  path: '/',
  secure: true,
};
const yahooCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'yahoo.com',
  name: 'BID',
  path: '/login',
  secure: false,
};

const openTabCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'sub.domain.com',
  name: 'openTab',
};

const githubCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'github.com',
  name: 'greylist',
};

const personalGoogleCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'google.com',
  name: 'NID',
  path: '/',
  secure: true,
  storeId: 'firefox-container-1',
};

const restartCleanCookie: CookiePropertiesCleanup = {
  ...mockCookie,
  domain: 'restart.clean',
  name: 'cleanOnRestart',
};

describe('CleanupService', () => {
  beforeEach(() => {
    // For First Party Isolations not enabled
    when(global.browser.cookies.getAll)
      .calledWith({ domain: '' })
      .mockResolvedValue([] as never);
    when(global.browser.runtime.getManifest)
      .calledWith()
      .mockReturnValue({ version: '0.12.34' });
    when(global.browser.notifications.create)
      .calledWith(expect.any(String), expect.any(Object))
      .mockResolvedValue('testID' as never);
    when(global.browser.notifications.clear)
      .calledWith(expect.any(String))
      .mockResolvedValue(true as never);
  });
  afterEach(() => {
    clear();
  });
  describe('cleanCookies()', () => {
    const cookies = [
      googleCookie,
      personalGoogleCookie,
      openTabCookie,
      yahooCookie,
      youtubeCookie,
    ];

    const removeCookies: CleanReasonObject[] = cookies.map((cookie) => {
      return {
        cached: false,
        cleanCookie: true,
        cookie,
        reason: ReasonClean.NoMatchedExpression,
      } as CleanReasonObject;
    });

    beforeAll(() => {
      when(global.browser.i18n.getMessage)
        .calledWith(expect.any(String))
        .mockReturnValue('');
      when(global.browser.i18n.getMessage)
        .calledWith(expect.any(String), expect.any(Array))
        .mockReturnValue('');
    });

    it('should be called 5 times for cookies.remove', async () => {
      await cleanCookies(initialState, removeCookies);
      expect(global.browser.cookies.remove).toHaveBeenCalledTimes(5);
    });

    it('should throw an error for cookies.remove', async () => {
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValueOnce(true as never)
        .mockRejectedValueOnce(new Error('test') as never);
      await expect(cleanCookies(initialState, removeCookies)).rejects.toThrow();
      expect(global.browser.cookies.remove.mock.results[2].value).toEqual(
        undefined,
      );
      expect(global.browser.cookies.remove.mock.results[3].value).toEqual(
        undefined,
      );
    });

    it('passes the cookie partitionKey to remove when supported', async () => {
      const partitionedState: State = {
        ...initialState,
        cache: { supportsPartitionedCookies: true },
      };
      const partitionedCookie: CookiePropertiesCleanup = {
        ...youtubeCookie,
        partitionKey: { topLevelSite: 'https://example.com' },
      };
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValue({} as never);
      await cleanCookies(partitionedState, [
        {
          cached: false,
          cleanCookie: true,
          cookie: partitionedCookie,
          reason: ReasonClean.NoMatchedExpression,
        } as CleanReasonObject,
      ]);
      expect(global.browser.cookies.remove).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'SID',
          partitionKey: { topLevelSite: 'https://example.com' },
        }),
      );
    });

    it('omits partitionKey from remove for an unpartitioned cookie', async () => {
      const partitionedState: State = {
        ...initialState,
        cache: { supportsPartitionedCookies: true },
      };
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValue({} as never);
      await cleanCookies(partitionedState, [
        {
          cached: false,
          cleanCookie: true,
          cookie: youtubeCookie,
          reason: ReasonClean.NoMatchedExpression,
        } as CleanReasonObject,
      ]);
      expect(global.browser.cookies.remove.mock.calls[0][0]).not.toHaveProperty(
        'partitionKey',
      );
    });
  });

  describe('cleanCookiesOperation()', () => {
    const cleanupProperties: CleanupProperties = {
      startup: false,
      ignoreOpenTabs: false,
    };
    beforeEach(() => {
      when(global.browser.tabs.query)
        .calledWith(expect.any(Object))
        .mockResolvedValue([
          {
            cookieStoreId: 'firefox-default',
            url: 'https://google.com/search',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'http://facebook.com/search',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'http://sub.domain.com',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'moz-extension://test/settings/settings.html',
          },
        ] as never);
      advanceTo(new Date('2020-06-01 12:34:56'));
    });
    afterEach(() => {
      when(global.browser.extension.isAllowedIncognitoAccess)
        .calledWith()
        .mockResolvedValue(false as never);
      when(global.browser.cookies.getAll)
        .calledWith(expect.any(Object))
        .mockResolvedValue([] as never);
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValue({} as never);
    });

    it('should not clean anything if browserDetect value is missing or is not Firefox or Chrome', async () => {
      const spyBrowserDetect = jest.spyOn(global, 'browserDetect');
      await cleanCookiesOperation(sampleState, cleanupProperties);
      expect(spyBrowserDetect).toHaveBeenCalledTimes(1);
      expect(global.browser.cookies.remove).not.toHaveBeenCalled();
    });

    it('should not show the error notification if the error thrown during fetching cookies is not an error type', async () => {
      when(global.browser.cookies.getAll)
        .calledWith(expect.any(Object))
        .mockRejectedValueOnce('test' as never);
      await cleanCookiesOperation(sampleState, cleanupProperties);
      expect(spyLib.cadLog).not.toHaveBeenCalled();
    });
    it('should not show the error notification if the error thrown during cleaning of cookies is not an error type', async () => {
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockRejectedValueOnce('test' as never);
      await cleanCookiesOperation(sampleState, cleanupProperties);
      expect(spyLib.throwErrorNotification).not.toHaveBeenCalled();
    });

    describe('via Firefox Browser / Common Functions', () => {
      const firefoxState = {
        ...sampleState,
        cache: {
          browserDetect: browserName.Firefox,
          browserVersion: '77',
          platformOs: 'desktop',
        },
      };
      const firefoxDebugState = {
        ...firefoxState,
        settings: {
          ...firefoxState.settings,
          [SettingID.DEBUG_MODE]: {
            name: SettingID.DEBUG_MODE,
            value: true,
          },
        },
      };
      beforeEach(() => {
        when(global.browser.contextualIdentities.query)
          .calledWith({})
          .mockResolvedValue([
            { cookieStoreId: 'firefox-container-1' },
          ] as never);
        when(global.browser.cookies.getAllCookieStores)
          .calledWith()
          .mockResolvedValue([{ id: 'firefox-default' }] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: 'firefox-default' })
          .mockResolvedValue([
            mockCookie, // no list
            googleCookie, // greylist, opentab
            youtubeCookie, // whitelist
            yahooCookie, // no list
            openTabCookie, // opentab
            githubCookie, // greylist
          ] as never);
      });

      it('Regular clean, exclude open tabs.', async () => {
        const ffResult = await cleanCookiesOperation(
          firefoxState,
          cleanupProperties,
        );
        expect(
          global.browser.contextualIdentities.query,
        ).not.toHaveBeenCalled();
        expect(
          global.browser.extension.isAllowedIncognitoAccess,
        ).toHaveBeenCalledTimes(1);
        expect(global.browser.cookies.getAllCookieStores).toHaveBeenCalledTimes(
          1,
        );
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: 'firefox-default',
        });
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: 'default',
        });
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(2);
        expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
        expect(ffResult.cachedResults.dateTime.indexOf('12:34:56')).not.toBe(
          -1,
        );
        expect(ffResult.cachedResults.recentlyCleaned).toBe(2);
        expect(ffResult.setOfDeletedDomainCookies).toEqual([
          'test.com',
          'yahoo.com',
        ]);
      });

      it('If cleanupProperties is missing, presume Regular clean, exclude open tabs.', async () => {
        await cleanCookiesOperation(firefoxState);
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(2);
      });

      it('Browser Restart clean, exclude open tabs.', async () => {
        const ffResult = await cleanCookiesOperation(firefoxState, {
          ...cleanupProperties,
          startup: true,
        });
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(3);
        expect(ffResult.cachedResults.recentlyCleaned).toBe(3);
        expect(ffResult.setOfDeletedDomainCookies).toEqual([
          'test.com',
          'yahoo.com',
          'github.com',
        ]);
      });

      it('Browser Restart clean, include open tabs.', async () => {
        const ffResult = await cleanCookiesOperation(firefoxState, {
          startup: true,
          ignoreOpenTabs: true,
        });
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(5);
        expect(ffResult.cachedResults.recentlyCleaned).toBe(5);
        expect(ffResult.setOfDeletedDomainCookies).toEqual([
          'test.com',
          'google.com',
          'yahoo.com',
          'sub.domain.com',
          'github.com',
        ]);
      });

      it('Regular clean, include open tabs.', async () => {
        const ffResult = await cleanCookiesOperation(firefoxState, {
          ...cleanupProperties,
          ignoreOpenTabs: true,
        });
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(3);
        expect(ffResult.cachedResults.recentlyCleaned).toBe(3);
        expect(ffResult.setOfDeletedDomainCookies).toEqual([
          'test.com',
          'yahoo.com',
          'sub.domain.com',
        ]);
      });

      it('Regular clean, exclude open tabs, with only cookies in open tabs/whitelist.', async () => {
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: 'firefox-default' })
          .mockResolvedValue([googleCookie, youtubeCookie] as never);
        const ffResult = await cleanCookiesOperation(
          firefoxState,
          cleanupProperties,
        );
        expect(global.browser.cookies.remove).not.toHaveBeenCalled();
        expect(ffResult.cachedResults.recentlyCleaned).toBe(0);
        expect(ffResult.setOfDeletedDomainCookies).toEqual([]);
      });

      it('reports the third-party host (not the whitelisted partition site) for a cross-site partitioned deletion', async () => {
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: 'firefox-default' })
          .mockResolvedValue([
            {
              ...mockCookie,
              domain: 'tracker.com',
              name: 'p2',
              partitionKey: { topLevelSite: 'https://youtube.com' },
            },
          ] as never);
        const ffResult = await cleanCookiesOperation(
          firefoxState,
          cleanupProperties,
        );
        expect(global.browser.cookies.remove).toHaveBeenCalledTimes(1);
        // The actual removed host must be reported, and the whitelisted
        // partition site (youtube.com) must NOT appear in the summary.
        expect(ffResult.setOfDeletedDomainCookies).toEqual(['tracker.com']);
        expect(ffResult.setOfDeletedDomainCookies).not.toContain('youtube.com');
      });

      it('Regular clean, exclude open tabs to catch errors during browser.cookies.getAll', async () => {
        when(global.browser.cookies.getAll)
          .calledWith(expect.any(Object))
          .mockRejectedValue(new Error('test') as never);
        await cleanCookiesOperation(firefoxState, cleanupProperties);
        expect(global.console.error).toHaveBeenCalledTimes(2);
      });

      it('Debug mode should sanitize cookie value', async () => {
        await cleanCookiesOperation(firefoxDebugState, cleanupProperties);
        // isSafeToCleanObjects Result: cookie.value sanitize (lines 498-507)
        expect(spyLib.cadLog.mock.calls[18][0].x[0].cookie.value).toBe('***');
        // markedForDeletion Result cookie.value sanitize (lines 517-526)
        expect(spyLib.cadLog.mock.calls[25][0].x[0].cookie.value).toBe('***');
      });

      it('Regular clean, exclude open tabs to include errors during cleanCookies / browser.cookies.remove', async () => {
        when(global.browser.cookies.remove)
          .calledWith(expect.any(Object))
          .mockRejectedValue(new Error('test') as never);
        await cleanCookiesOperation(firefoxState, cleanupProperties);
        expect(spyLib.throwErrorNotification).toHaveBeenCalledTimes(1);
      });

      it('should include private cookieStores if extension allowed in private browsing mode', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        await cleanCookiesOperation(firefoxState, cleanupProperties);
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: 'firefox-private',
        });
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: 'private',
        });
      });

      it('should not include sites from private containers in site data domains', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: 'firefox-private' })
          .mockResolvedValue([
            {
              ...mockCookie,
              domain: 'private.com',
              hostname: 'private.com',
              mainDomain: 'private.com',
              preparedCookieDomain: 'https://private.com/',
              storeId: 'firefox-private',
            },
          ] as never);
        const result = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_CACHE]: {
                name: SettingID.CLEANUP_CACHE,
                value: true,
              },
            },
            cache: {
              ...firefoxState.cache,
              browserVersion: '78',
            },
          },
          cleanupProperties,
        );
        expect(result.cachedResults.browsingDataCleanup.Cache).toEqual(
          expect.not.arrayContaining(['private.com']),
        );
      });

      it('should not clean containers if contextualIdentities is disabled', async () => {
        when(global.browser.cookies.getAllCookieStores)
          .calledWith()
          .mockResolvedValue([
            { id: 'firefox-default' },
            { id: 'firefox-container-1' },
          ] as never);
        await cleanCookiesOperation(firefoxState, cleanupProperties);
        expect(global.browser.cookies.getAll).not.toHaveBeenCalledWith({
          storeId: 'firefox-container-1',
        });
      });

      it('Regular clean, exclude open tabs with contextualIdentities enabled', async () => {
        const contextState = {
          ...firefoxState,
          settings: {
            ...firefoxState.settings,
            [SettingID.CONTEXTUAL_IDENTITIES]: {
              name: SettingID.CONTEXTUAL_IDENTITIES,
              value: true,
            },
          },
        };
        await cleanCookiesOperation(contextState, cleanupProperties);
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: 'firefox-container-1',
        });
      });

      it('should have youtube.com as part of domains that has cache cleared', async () => {
        const ffResult = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_CACHE]: {
                name: SettingID.CLEANUP_CACHE,
                value: true,
              },
            },
            cache: {
              ...firefoxState.cache,
              browserVersion: '78',
            },
          },
          cleanupProperties,
        );
        expect(
          ffResult.cachedResults.browsingDataCleanup[SiteDataType.CACHE],
        ).toEqual(expect.arrayContaining(['youtube.com']));
      });

      it('should have test.com as part of domains that has indexedDB cleared', async () => {
        const ffResult = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_INDEXEDDB]: {
                name: SettingID.CLEANUP_INDEXEDDB,
                value: true,
              },
            },
            cache: {
              ...firefoxState.cache,
              browserVersion: '78',
            },
          },
          cleanupProperties,
        );
        expect(
          ffResult.cachedResults.browsingDataCleanup[SiteDataType.INDEXEDDB],
        ).toEqual(expect.arrayContaining(['test.com']));
      });

      it('should have test.com as part of domains that has localstorage cleared', async () => {
        const ffResult = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_LOCALSTORAGE]: {
                name: SettingID.CLEANUP_LOCALSTORAGE,
                value: true,
              },
            },
          },
          cleanupProperties,
        );
        expect(
          ffResult.cachedResults.browsingDataCleanup[SiteDataType.LOCALSTORAGE],
        ).toEqual(expect.arrayContaining(['test.com']));
      });
      it('should have test.com as part of domains that has pluginData cleared', async () => {
        const ffResult = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_PLUGINDATA]: {
                name: SettingID.CLEANUP_PLUGINDATA,
                value: true,
              },
            },
            cache: {
              ...firefoxState.cache,
              browserVersion: '78',
            },
          },
          cleanupProperties,
        );
        expect(
          ffResult.cachedResults.browsingDataCleanup[SiteDataType.PLUGINDATA],
        ).toEqual(expect.arrayContaining(['test.com']));
      });
      it('should have test.com as part of domains that has serviceWorkers cleared', async () => {
        const ffResult = await cleanCookiesOperation(
          {
            ...firefoxState,
            settings: {
              ...firefoxState.settings,
              [SettingID.CLEANUP_SERVICEWORKERS]: {
                name: SettingID.CLEANUP_SERVICEWORKERS,
                value: true,
              },
            },
            cache: {
              ...firefoxState.cache,
              browserVersion: '78',
            },
          },
          cleanupProperties,
        );
        expect(
          ffResult.cachedResults.browsingDataCleanup[
            SiteDataType.SERVICEWORKERS
          ],
        ).toEqual(expect.arrayContaining(['test.com']));
      });
    });

    describe('via Chrome Browser (Only specifics)', () => {
      const chromeState = {
        ...sampleState,
        cache: {
          browserDetect: browserName.Chrome,
        },
      };
      const chromeCookies = [
        { ...mockCookie, storeId: '0' },
        { ...googleCookie, storeId: '0' },
        { ...youtubeCookie, storeId: '0' },
        { ...yahooCookie, storeId: '0' },
      ];

      beforeEach(() => {
        when(global.browser.cookies.getAllCookieStores)
          .calledWith()
          .mockResolvedValue([{ id: '0' }] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '0' })
          .mockResolvedValue(chromeCookies as never);
      });

      it('Regular clean, exclude open tabs (Chrome).', async () => {
        await cleanCookiesOperation(chromeState, cleanupProperties);
        expect(
          global.browser.extension.isAllowedIncognitoAccess,
        ).toHaveBeenCalledTimes(1);
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: '0',
        });
      });

      it('should include private cookieStores if extension allowed in incognito mode', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        await cleanCookiesOperation(chromeState, cleanupProperties);
        expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
          storeId: '1',
        });
      });
    });

    describe('via Edge', () => {
      const edgeState: State = {
        ...sampleState,
        cache: { browserDetect: browserName.EdgeChromium },
        lists: {
          default: [
            {
              expression: 'keep.com',
              id: 'edge-1',
              listType: ListType.WHITE,
              storeId: 'default',
            },
          ],
        },
        settings: {
          ...sampleState.settings,
          [SettingID.CLEANUP_LOCALSTORAGE]: {
            name: SettingID.CLEANUP_LOCALSTORAGE,
            value: true,
          },
        },
      };
      const keepCookie = {
        ...mockCookie,
        domain: 'keep.com',
        hostname: 'keep.com',
        mainDomain: 'keep.com',
        storeId: '0',
      };
      const exampleCookie = {
        ...mockCookie,
        domain: 'example.com',
        hostname: 'example.com',
        mainDomain: 'example.com',
        storeId: '0',
      };

      beforeEach(() => {
        when(global.browser.tabs.query)
          .calledWith(expect.any(Object))
          .mockResolvedValue([] as never);
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(false as never);
        when(global.browser.cookies.getAllCookieStores)
          .calledWith()
          .mockResolvedValue([{ id: '0' }] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '0' })
          .mockResolvedValue([keepCookie, exampleCookie] as never);
        when(global.browser.cookies.remove)
          .calledWith(expect.any(Object))
          .mockResolvedValue({} as never);
        when(global.browser.browsingData.remove)
          .calledWith(expect.any(Object), expect.any(Object))
          .mockResolvedValue(undefined as never);
      });

      it('keeps a whitelisted cookie on Edge', async () => {
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.cookies.remove).toHaveBeenCalledWith(
          expect.objectContaining({ name: exampleCookie.name, storeId: '0' }),
        );
        expect(global.browser.cookies.remove).not.toHaveBeenCalledWith(
          expect.objectContaining({ url: expect.stringContaining('keep.com') }),
        );
      });

      const removedOrigins = (): string[] =>
        (global.browser.browsingData.remove as jest.Mock).mock.calls.reduce(
          (acc: string[], c: unknown[]) =>
            acc.concat((c[0] as { origins?: string[] }).origins || []),
          [] as string[],
        );

      it('cleans site data on Edge using origins', async () => {
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.browsingData.remove).toHaveBeenCalledWith(
          { origins: expect.arrayContaining(['https://example.com']) },
          { localStorage: true },
        );
        expect(removedOrigins()).not.toContain('https://keep.com');
      });

      it('judges an InPrivate cookie on Edge by the normal lists', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '0' })
          .mockResolvedValue([] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '1' })
          .mockResolvedValue([
            { ...keepCookie, storeId: '1' },
            { ...exampleCookie, storeId: '1' },
          ] as never);
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.cookies.remove).toHaveBeenCalledWith(
          expect.objectContaining({ url: 'https://example.com/', storeId: '1' }),
        );
        expect(global.browser.cookies.remove).not.toHaveBeenCalledWith(
          expect.objectContaining({ url: expect.stringContaining('keep.com') }),
        );
      });

      it('protects an open tab only in its own window', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        when(global.browser.tabs.query)
          .calledWith(expect.any(Object))
          .mockResolvedValue([
            { incognito: false, url: 'https://example.com/page' },
          ] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '1' })
          .mockResolvedValue([{ ...exampleCookie, storeId: '1' }] as never);
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.cookies.remove).toHaveBeenCalledWith(
          expect.objectContaining({ url: 'https://example.com/', storeId: '1' }),
        );
        expect(global.browser.cookies.remove).not.toHaveBeenCalledWith(
          expect.objectContaining({ url: 'https://example.com/', storeId: '0' }),
        );
      });

      it('cleans an InPrivate cookie on Edge without touching site data', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '0' })
          .mockResolvedValue([] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '1' })
          .mockResolvedValue([{ ...exampleCookie, storeId: '1' }] as never);
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.cookies.remove).toHaveBeenCalledWith(
          expect.objectContaining({ url: 'https://example.com/', storeId: '1' }),
        );
        expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
      });

      it('cleans a Firefox private cookie without touching site data', async () => {
        when(global.browser.extension.isAllowedIncognitoAccess)
          .calledWith()
          .mockResolvedValue(true as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: '0' })
          .mockResolvedValue([] as never);
        when(global.browser.cookies.getAll)
          .calledWith({ storeId: 'firefox-private' })
          .mockResolvedValue([
            { ...exampleCookie, storeId: 'firefox-private' },
          ] as never);
        await cleanCookiesOperation(
          {
            ...edgeState,
            cache: {
              browserDetect: browserName.Firefox,
              browserVersion: '77',
              platformOs: 'desktop',
            },
          },
          cleanupProperties,
        );
        expect(global.browser.cookies.remove).toHaveBeenCalledWith(
          expect.objectContaining({
            url: 'https://example.com/',
            storeId: 'firefox-private',
          }),
        );
        expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
      });

      it('keeps the data of a site open in an Edge tab', async () => {
        when(global.browser.tabs.query)
          .calledWith(expect.any(Object))
          .mockResolvedValue([
            { incognito: false, url: 'https://example.com/page' },
          ] as never);
        await cleanCookiesOperation(edgeState, cleanupProperties);
        expect(global.browser.cookies.remove).not.toHaveBeenCalledWith(
          expect.objectContaining({ url: expect.stringContaining('example.com') }),
        );
        expect(removedOrigins()).not.toContain('https://example.com');
      });
    });
  });

  describe('cleanCookiesOperation() with domainsToClean registry', () => {
    const firefoxRegistryState = {
      ...sampleState,
      cache: {
        browserDetect: browserName.Firefox,
        browserVersion: '77',
        platformOs: 'desktop',
      },
      settings: {
        ...sampleState.settings,
        [SettingID.CLEANUP_LOCALSTORAGE]: {
          name: SettingID.CLEANUP_LOCALSTORAGE,
          value: true,
        },
      },
      domainsToClean: ['registry-only.com'],
    };

    beforeEach(() => {
      when(global.browser.tabs.query)
        .calledWith(expect.any(Object))
        .mockResolvedValue([] as never);
      when(global.browser.extension.isAllowedIncognitoAccess)
        .calledWith()
        .mockResolvedValue(false as never);
      when(global.browser.cookies.getAllCookieStores)
        .calledWith()
        .mockResolvedValue([{ id: 'firefox-default' }] as never);
      when(global.browser.cookies.getAll)
        .calledWith(expect.any(Object))
        .mockResolvedValue([] as never);
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockResolvedValue(undefined as never);
    });

    it('cleans site data for a registry hostname that left no cookie (startup)', async () => {
      await cleanCookiesOperation(firefoxRegistryState, {
        startup: true,
        ignoreOpenTabs: false,
      });
      const removeCalls = (global.browser.browsingData.remove as jest.Mock).mock
        .calls;
      const cleanedHostnames = removeCalls.reduce(
        (acc: string[], c: unknown[]) =>
          acc.concat((c[0] as { hostnames?: string[] }).hostnames || []),
        [] as string[],
      );
      expect(cleanedHostnames).toContain('registry-only.com');
    });

    it('also cleans site data for a registry hostname during a non-startup run', async () => {
      await cleanCookiesOperation(firefoxRegistryState, {
        startup: false,
        ignoreOpenTabs: false,
      });
      const removeCalls = (global.browser.browsingData.remove as jest.Mock).mock
        .calls;
      const cleanedHostnames = removeCalls.reduce(
        (acc: string[], c: unknown[]) =>
          acc.concat((c[0] as { hostnames?: string[] }).hostnames || []),
        [] as string[],
      );
      expect(cleanedHostnames).toContain('registry-only.com');
    });

    it('does NOT clean a registry hostname that is whitelisted', async () => {
      const whitelistedState = {
        ...firefoxRegistryState,
        lists: {
          default: [
            {
              expression: 'registry-only.com',
              listType: ListType.WHITE,
              storeId: 'default',
            },
          ],
        },
      };
      await cleanCookiesOperation(whitelistedState, {
        startup: true,
        ignoreOpenTabs: false,
      });
      const removeCalls = (global.browser.browsingData.remove as jest.Mock).mock
        .calls;
      const cleanedHostnames = removeCalls.reduce(
        (acc: string[], c: unknown[]) =>
          acc.concat((c[0] as { hostnames?: string[] }).hostnames || []),
        [] as string[],
      );
      expect(cleanedHostnames).not.toContain('registry-only.com');
    });

    it('reports an unprotected registry hostname as safe to drop from the registry', async () => {
      const result = await cleanCookiesOperation(firefoxRegistryState, {
        startup: false,
        ignoreOpenTabs: false,
      });
      expect(result.registryDomainsToRemove).toContain('registry-only.com');
    });

    it('does NOT report a registry hostname open in a tab as safe to drop', async () => {
      when(global.browser.tabs.query)
        .calledWith(expect.any(Object))
        .mockResolvedValue([
          {
            cookieStoreId: 'firefox-default',
            url: 'https://registry-only.com/page',
          },
        ] as never);
      const result = await cleanCookiesOperation(firefoxRegistryState, {
        startup: false,
        ignoreOpenTabs: false,
      });
      expect(result.registryDomainsToRemove).not.toContain('registry-only.com');
    });

    it('reports a whitelisted registry hostname as safe to drop from the registry', async () => {
      const whitelistedState = {
        ...firefoxRegistryState,
        lists: {
          default: [
            {
              expression: 'registry-only.com',
              listType: ListType.WHITE,
              storeId: 'default',
            },
          ],
        },
      };
      const result = await cleanCookiesOperation(whitelistedState, {
        startup: true,
        ignoreOpenTabs: false,
      });
      expect(result.registryDomainsToRemove).toContain('registry-only.com');
    });
  });

  describe('cleanSiteData()', () => {
    afterEach(() => {
      spyCleanupService.removeSiteData.mockRestore();
    });
    const mockCleanReasonObj: CleanReasonObject = {
      cached: false,
      cleanCookie: true,
      cookie: {
        ...youtubeCookie,
      },
      expression: {
        ...whiteListYoutube,
      },
      openTabStatus: OpenTabStatus.TabsWasNotIgnored,
      reason: ReasonClean.MatchedExpressionButNoCookieName,
    };
    const mockCleanReasonObjFile = {
      ...mockCleanReasonObj,
      cookie: {
        ...fileCookie,
      },
    };

    it('should return domains cleaned if there are domains to clean', async () => {
      const result = await cleanSiteData(
        sampleState,
        SiteDataType.CACHE,
        [
          {
            ...mockCleanReasonObj,
            expression: {
              ...whiteListYoutube,
            },
          },
        ],
        browserName.Firefox,
        false,
      );
      expect(result).toEqual(['youtube.com']);
    });

    it('should return empty array if no domains to clean', async () => {
      const result = await cleanSiteData(
        sampleState,
        SiteDataType.CACHE,
        [mockCleanReasonObjFile],
        browserName.Firefox,
        false,
      );
      expect(result).toEqual([]);
    });

    it('should return empty array if removeSiteData returned false', async () => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockRejectedValue(new Error('test') as never);
      const result = await cleanSiteData(
        sampleState,
        SiteDataType.CACHE,
        [
          {
            ...mockCleanReasonObj,
            expression: {
              ...whiteListYoutube,
            },
          },
        ],
        browserName.Firefox,
        false,
      );
      expect(result).toEqual([]);
    });

    it('should call browserDetect if one in cache is undefined', async () => {
      const spyBrowserDetect = jest.spyOn(global, 'browserDetect');
      await cleanSiteData(
        sampleState,
        SiteDataType.CACHE,
        [mockCleanReasonObj],
        undefined,
        false,
      );
      expect(spyBrowserDetect).toHaveBeenCalledTimes(1);
    });
  });

  describe('clearCookiesForThisDomain()', () => {
    afterEach(() => {
      global.browser.cookies.getAll.mockReset();
      global.browser.cookies.remove.mockReset();
      global.browser.notifications.create.mockReset();
    });
    const googleCookie2: CookiePropertiesCleanup = {
      ...googleCookie,
      name: 'SID',
    };

    const googleTab = {
      ...sampleTab,
      url: 'https://google.com',
    };

    beforeEach(() => {
      when(global.browser.cookies.getAll)
        .calledWith({ domain: '' })
        .mockResolvedValue([] as never);
      when(global.browser.i18n.getMessage)
        .calledWith(expect.any(String), [
          expect.any(Number),
          expect.any(Number),
        ])
        .mockReturnValue('0');
    });

    it('reads the Incognito store for an Incognito tab on Chromium', async () => {
      const edge = {
        ...initialState,
        cache: { browserDetect: browserName.EdgeChromium },
      };
      when(global.browser.cookies.getAll)
        .calledWith(expect.any(Object))
        .mockResolvedValue([] as never);
      await clearCookiesForThisDomain(edge, {
        ...googleTab,
        cookieStoreId: undefined,
        incognito: true,
      });
      expect(global.browser.cookies.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ domain: 'google.com', storeId: '1' }),
      );
    });

    it('should clean all cookies for active tab domain and show notification.', async () => {
      when(global.browser.cookies.getAll)
        .calledWith({ domain: 'google.com', storeId: 'firefox-default' })
        .mockResolvedValue([googleCookie, googleCookie2] as never);
      when(global.browser.cookies.remove)
        .calledWith(expect.anything())
        .mockResolvedValue({} as never);

      expect(await clearCookiesForThisDomain(initialState, googleTab)).toBe(
        true,
      );
      expect(global.browser.cookies.remove).toHaveBeenCalledTimes(2);
      expect(global.browser.notifications.create).toHaveBeenCalledTimes(1);
      expect(global.browser.i18n.getMessage.mock.calls[1][0]).toBe(
        'manualCleanSuccess',
      );
      expect(global.browser.i18n.getMessage.mock.calls[2][1]).toEqual([
        '2',
        '2',
      ]);
    });

    it('should just show notification if active tab domain has no cookies', async () => {
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValue({} as never);
      when(global.browser.cookies.getAll)
        .calledWith(expect.any(Object))
        .mockResolvedValue([] as never);

      expect(await clearCookiesForThisDomain(initialState, googleTab)).toBe(
        false,
      );
      expect(global.browser.cookies.remove).toHaveBeenCalledTimes(0);
      expect(global.browser.notifications.create).toHaveBeenCalledTimes(1);
      expect(global.browser.i18n.getMessage.mock.calls[1][0]).toBe(
        'manualCleanNothing',
      );
    });

    it('should just show notification if active tab domain has only one cookie that for some reason cannot be cleared.', async () => {
      when(global.browser.cookies.getAll)
        .calledWith({ domain: 'google.com', storeId: 'firefox-default' })
        .mockResolvedValue([googleCookie] as never);
      when(global.browser.cookies.remove)
        .calledWith(expect.any(Object))
        .mockResolvedValue(null as never);

      expect(await clearCookiesForThisDomain(initialState, googleTab)).toBe(
        false,
      );
      expect(global.browser.cookies.remove).toHaveBeenCalledTimes(1);
      expect(global.browser.notifications.create).toHaveBeenCalledTimes(1);
      expect(global.browser.i18n.getMessage.mock.calls[1][0]).toBe(
        'manualCleanSuccess',
      );
      // browser.i18n.getMessage for number of cookies cleaned.
      expect(global.browser.i18n.getMessage.mock.calls[2][1]).toEqual([
        '0',
        '1',
      ]);
    });

    it('requests partitioned cookies when support is cached', async () => {
      const partitionedState: State = {
        ...initialState,
        cache: { supportsPartitionedCookies: true },
      };
      when(global.browser.cookies.getAll)
        .calledWith({
          domain: 'google.com',
          storeId: 'firefox-default',
          partitionKey: {},
        })
        .mockResolvedValue([] as never);
      await clearCookiesForThisDomain(partitionedState, googleTab);
      expect(global.browser.cookies.getAll).toHaveBeenCalledWith({
        domain: 'google.com',
        storeId: 'firefox-default',
        partitionKey: {},
      });
    });
  });

  describe('clearSiteDataForThisDomain()', () => {
    it('should return false if hostname is empty', async () => {
      expect(await clearSiteDataForThisDomain(initialState, 'All', '')).toBe(
        false,
      );
    });
    it('should return false if hostname only has whitespaces', async () => {
      expect(
        await clearSiteDataForThisDomain(
          initialState,
          SiteDataType.CACHE,
          '  ',
        ),
      ).toBe(false);
    });
    it('should NOT clear fileSystems in the All loop on Firefox', async () => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockResolvedValue(undefined as never);
      const ffAllState = {
        ...initialState,
        cache: {
          browserDetect: browserName.Firefox,
          browserVersion: '78',
          platformOs: 'desktop',
        },
      };
      await clearSiteDataForThisDomain(ffAllState, 'All', 'example.com');
      expect(global.browser.browsingData.remove).not.toHaveBeenCalledWith(
        expect.any(Object),
        { fileSystems: true },
      );
    });

    it('should clear fileSystems in the All loop on Chrome', async () => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockResolvedValue(undefined as never);
      const chromeAllState = {
        ...initialState,
        cache: {
          browserDetect: browserName.Chrome,
          browserVersion: '120',
          platformOs: 'desktop',
        },
      };
      await clearSiteDataForThisDomain(chromeAllState, 'All', 'example.com');
      expect(global.browser.browsingData.remove).toHaveBeenCalledWith(
        expect.any(Object),
        { fileSystems: true },
      );
    });

    it.each([browserName.Chrome, browserName.Firefox])(
      'never clears site data from a private tab on %s',
      async (name) => {
        const privateState = {
          ...initialState,
          cache: { browserDetect: name, browserVersion: '120' },
        };
        expect(
          await clearSiteDataForThisDomain(
            privateState,
            'All',
            'example.com',
            true,
          ),
        ).toBe(false);
        expect(
          await clearSiteDataForThisDomain(
            privateState,
            SiteDataType.LOCALSTORAGE,
            'example.com',
            true,
          ),
        ).toBe(false);
        expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
      },
    );
  });

  describe('filterSiteData()', () => {
    it('should return false for a blank cookie hostname', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
          hostname: '',
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(false);
    });

    it('should return true because of no matched expression', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(true);
    });

    it('should return false for a cross-site partitioned cookie (browsingData.remove cannot target the partition)', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
          domain: 'youtube.com',
          // hostname/mainDomain reflect the partition site after prepareCookie
          hostname: 'whosampled.com',
          mainDomain: 'whosampled.com',
          partitionKey: { topLevelSite: 'https://whosampled.com' },
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(false);
    });

    it('should return true for a same-site partitioned cookie (host and partition match, browsingData.remove is correct)', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
          domain: 'youtube.com',
          hostname: 'youtube.com',
          mainDomain: 'youtube.com',
          partitionKey: { topLevelSite: 'https://youtube.com' },
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(true);
    });
    it('should return true because of no matched expression on a CAD Cookie', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.CADSiteDataCookie,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(true);
    });
    it('should return true because of no matched expression on a CAD Cookie on restart', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.CADSiteDataCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(true);
    });
    it('should return true because of matched expression on a CAD Cookie on restart', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        expression: {
          ...restartListCleanTest,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.CADSiteDataCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(result).toBe(true);
    });

    it('should return false because of a matched expression but cleanLocalStorage was undefined', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...youtubeCookie,
        },
        expression: {
          ...whiteListYoutube,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.MatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });

    it('should return true because of a matched expression but do not keep localstorage', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...youtubeCookie,
        },
        expression: {
          ...whiteListYoutube,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.MatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });

    it('should return false because of a matched expression but do not keep localstorage + in an open tab', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...youtubeCookie,
        },
        expression: {
          ...whiteListYoutube,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.OpenTabs,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });

    it('should not sanitize cookie value in cadLog if debug is off', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      filterSiteData(cleanReasonObj, SiteDataType.CACHE);
      expect(
        spyLib.cadLog.mock.calls[0][0].x.CleanReasonObject.cookie.value,
      ).toEqual('value');
    });
    it('should sanitize cookie value in cadLog if debug is on', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.NoMatchedExpression,
      };
      filterSiteData(cleanReasonObj, SiteDataType.CACHE, true);
      expect(
        spyLib.cadLog.mock.calls[0][0].x.CleanReasonObject.cookie.value,
      ).toEqual('***');
    });
    it('should return false because of greyList expression for localstorage', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.MatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return true because of greyList expression for localstorage and is restart cleanup mode', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.StartupCleanupAndGreyList,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });
    it('should return false because of whiteList expression with localstorage checked and is restart cleanup mode', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        expression: {
          ...whiteListAllExceptTwitter,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.CADSiteDataCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return true because of whiteList expression with localstorage unchecked and is restart cleanup mode', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        expression: {
          ...whiteListAllExceptTwitter,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.CADSiteDataCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });
    it('should return true because of greyList expression for localstorage, unchecked localstorage and is not restart cleanup.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.MatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });
    it('should return true because of greyList expression for localstorage, checked localstorage and is restart cleanup with expired cookie.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });
    it('should return true because of greyList expression for localstorage, checked localstorage (always clean) and is expired cookie but not restart cleanup.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
          cleanSiteData: [SiteDataType.LOCALSTORAGE],
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookie,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(true);
    });
    it('should return false because of greyList expression and is not restart cleanup but has expired cookie.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        expression: {
          ...restartListCleanTest,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookie,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return false because an expired cookie on restart with no matched expression has no site data opt-in.  Unlisted hosts are already covered by notInAnyList.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookieRestart,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return false because an expired cookie with no matched expression has no site data opt-in.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...restartCleanCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookie,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return false because a cookie kept by a matched expression never opts its site data in.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: false,
        cookie: {
          ...restartCleanCookie,
        },
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonKeep.MatchedExpression,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
    it('should return false because of whitelist expression and is expired cookie.', () => {
      const cleanReasonObj: CleanReasonObject = {
        cached: false,
        cleanCookie: true,
        cookie: {
          ...mockCookie,
        },
        expression: whiteListAllExceptTwitter,
        openTabStatus: OpenTabStatus.TabsWasNotIgnored,
        reason: ReasonClean.ExpiredCookie,
      };
      const result = filterSiteData(cleanReasonObj, SiteDataType.LOCALSTORAGE);
      expect(result).toBe(false);
    });
  });

  describe('isSafeToClean()', () => {
    const cleanupProperties = {
      cachedResults: {
        dateTime: '',
        recentlyCleaned: 0,
      },
      startup: false,
      hostnamesDeleted: new Set(),
      ignoreOpenTabs: false,
      openTabDomains: { 'firefox-default': ['example.com', 'mozilla.org'] },
      setOfDeletedDomainCookies: new Set(),
    };
    const expiredState = {
      ...sampleState,
      settings: {
        ...sampleState.settings,
        [SettingID.CLEAN_EXPIRED]: {
          name: SettingID.CLEAN_EXPIRED,
          value: true,
        },
      },
    };
    const greylistOffState: State = {
      ...sampleState,
      settings: {
        ...sampleState.settings,
        [SettingID.ENABLE_GREYLIST]: {
          name: SettingID.ENABLE_GREYLIST,
          value: false,
        },
      },
    };
    // Same as greylistOffState, plus CLEAN_EXPIRED on: used to prove a startup
    // run with greylist cleanup off still reports the non-Restart expiry
    // reason for a greylisted expression (Restart is policy, not cosmetic —
    // see the comment on the reason assignments in CleanupService.ts).
    const greylistOffExpiredState: State = {
      ...greylistOffState,
      settings: {
        ...greylistOffState.settings,
        [SettingID.CLEAN_EXPIRED]: {
          name: SettingID.CLEAN_EXPIRED,
          value: true,
        },
      },
    };

    it('should return true for yahoo.com', () => {
      const cookieProperty: CookiePropertiesCleanup = {
        ...mockCookie,
        hostname: 'yahoo.com',
        mainDomain: 'yahoo.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for youtube.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'youtube.com',
        mainDomain: 'youtube.com',
      };
      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    // CHIPS: a partitioned cookie is third-party state. It is kept only when
    // BOTH its partition top-level site AND its own host are whitelisted; any
    // cross-site combination is third-party and is cleaned (see #43).
    it('should clean a partitioned cookie whose host is whitelisted but partition is not', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://whosampled.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should clean a partitioned cookie whose host is not whitelisted but partition is (third-party tracker)', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'tracker.com',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.PartitionedThirdParty);
      expect(result.cleanCookie).toBe(true);
    });

    it('should clean a partitioned cookie whose host is a non-whitelisted subdomain-style tracker but partition is whitelisted', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: '.doubleclick.net',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.PartitionedThirdParty);
      expect(result.cleanCookie).toBe(true);
    });

    it('should keep a cross-site partitioned cookie when its non-whitelisted partition site has an open tab (grace period)', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'tracker.com',
        storeId: 'firefox-default',
        partitionKey: { topLevelSite: 'https://example.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.OpenTabs);
      expect(result.cleanCookie).toBe(false);
    });

    it('should keep a cross-site partitioned cookie when BOTH host and partition are whitelisted (Case 5 deferred to #58)', () => {
      const twoWhitelistState: State = {
        ...sampleState,
        lists: {
          ...sampleState.lists,
          default: [
            ...sampleState.lists.default,
            {
              expression: 'vimeo.com',
              id: '99',
              listType: ListType.WHITE,
              storeId: 'default',
            },
          ],
        },
      };
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://vimeo.com' },
      });

      const result = isSafeToClean(twoWhitelistState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    // #58: when the partition (top-level) site is set to keep first-party cookies
    // only, a Case-5 cross-site partitioned cookie is deleted even though its own
    // host is whitelisted.
    const firstPartyOnlyState = (firstPartyOnly: boolean): State => ({
      ...sampleState,
      lists: {
        ...sampleState.lists,
        default: [
          ...sampleState.lists.default,
          {
            expression: 'vimeo.com',
            id: '99',
            listType: ListType.WHITE,
            storeId: 'default',
            firstPartyOnly,
          },
        ],
      },
    });

    it('should clean a Case-5 partitioned cookie when the partition site is first-party only', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://vimeo.com' },
      });
      const result = isSafeToClean(firstPartyOnlyState(true), cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(true);
      expect(result.reason).toBe(ReasonClean.FirstPartyOnly);
      // The expression attached reflects the cookie's own host (what actually gets removed).
      expect(result.expression?.expression).toBe('youtube.com');
    });

    it('should keep a Case-5 partitioned cookie when the partition site is NOT first-party only', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://vimeo.com' },
      });
      const result = isSafeToClean(firstPartyOnlyState(false), cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(false);
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
    });

    it('should keep a first-party cookie under a first-party-only partition site', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'vimeo.com',
        partitionKey: { topLevelSite: 'https://vimeo.com' },
      });
      const result = isSafeToClean(firstPartyOnlyState(true), cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(false);
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
    });

    it('should report PartitionedThirdParty (not FirstPartyOnly) when the host is not whitelisted under a first-party-only partition', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'tracker.com',
        partitionKey: { topLevelSite: 'https://vimeo.com' },
      });
      const result = isSafeToClean(firstPartyOnlyState(true), cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(true);
      expect(result.reason).toBe(ReasonClean.PartitionedThirdParty);
    });

    it('should keep a cross-site partitioned cookie whose host is greylisted during normal cleanup', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'sub.google.com',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: false,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should clean a cross-site partitioned cookie whose host is greylisted during restart cleanup', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'sub.google.com',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.PartitionedThirdParty);
      expect(result.cleanCookie).toBe(true);
    });

    it('should keep a first-party partitioned cookie when its host/partition is whitelisted', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should keep a partitioned cookie whose partition site has an open tab', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'youtube.com',
        storeId: 'firefox-default',
        partitionKey: { topLevelSite: 'https://example.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.OpenTabs);
      expect(result.cleanCookie).toBe(false);
    });

    // Smell A: host protection for cross-site partitioned cookies must honour
    // cleanAllCookies/cookieNames, exactly as the unpartitioned path does. A host
    // configured to keep only a named cookie does NOT protect a partitioned cookie
    // with a different name, even though the partition site is whitelisted.
    it('should clean a cross-site partitioned cookie whose whitelisted host keeps only a different cookie name', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'examplewithcookiename.com',
        name: 'not-in-cookie-names',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(true);
      expect(result.reason).toBe(ReasonClean.PartitionedThirdParty);
      // Smell B: the expression attached reflects the host expression that drove
      // the clean decision, not the protected partition's expression.
      expect(result.expression?.expression).toBe('examplewithcookiename.com');
    });

    // Companion to the above: when the cookie name IS in the host keep-list, the
    // host is protected; with the partition also whitelisted, the cookie is kept.
    it('should keep a cross-site partitioned cookie whose whitelisted host keeps that cookie name (partition also whitelisted)', () => {
      const cookieProperty = prepareCookie({
        ...mockCookie,
        domain: 'examplewithcookiename.com',
        name: 'in-cookie-names',
        partitionKey: { topLevelSite: 'https://youtube.com' },
      });

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.cleanCookie).toBe(false);
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
    });

    it('should return true for sub.youtube.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'sub.youtube.com',
        mainDomain: 'youtube.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for google.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'google.com',
        mainDomain: 'google.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return false for github.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'github.com',
        mainDomain: 'github.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('keeps a greylisted cookie on a startup run when greylist cleanup is off', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'github.com',
        mainDomain: 'github.com',
      };

      const result = isSafeToClean(greylistOffState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('cleans an unlisted domain on a startup run when greylist cleanup is off, reporting StartupNoMatchedExpression', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'nomatch.com',
        mainDomain: 'nomatch.com',
      };

      const result = isSafeToClean(greylistOffState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.StartupNoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('cleans a greylisted cookie on a startup run when greylist cleanup is on', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'github.com',
        mainDomain: 'github.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.StartupCleanupAndGreyList);
      expect(result.cleanCookie).toBe(true);
    });

    it('keeps a cookie whose domain has an open tab on a startup run', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'example.com',
        mainDomain: 'example.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonKeep.OpenTabs);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return true for twitter.com when using regular expressions whiteListAllExceptTwitter', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'twitter.com',
        mainDomain: 'twitter.com',
      };
      const sampleRegExpState = {
        ...sampleState,
        lists: {
          ...sampleState.lists,
          default: [...sampleState.lists.default, whiteListAllExceptTwitter],
        },
      };

      const result = isSafeToClean(sampleRegExpState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true for google.com in Personal', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'google.com',
        mainDomain: 'google.com',
        storeId: 'firefox-container-1',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for sub.google.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'sub.google.com',
        mainDomain: 'google.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return false for example.com because of opentab', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'example.com',
        mainDomain: 'example.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.OpenTabs);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return false for sub.example.com', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'sub.example.com',
        mainDomain: 'example.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.OpenTabs);
      expect(result.openTabStatus).toBe(OpenTabStatus.TabsWasNotIgnored);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return true for sub.example.com because tabs were ignored', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'sub.example.com',
        mainDomain: 'example.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        ignoreOpenTabs: true,
        openTabDomains: {},
      });
      expect(result.reason).toBe(ReasonClean.NoMatchedExpression);
      expect(result.openTabStatus).toBe(OpenTabStatus.TabsWereIgnored);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true for Facebook in Personal onStartup with Facebook in the Greylist', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'facebook.com',
        mainDomain: 'facebook.com',
        storeId: 'firefox-container-1',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.StartupCleanupAndGreyList);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true for startup cleanup and no matched expression', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'nomatch.com',
        mainDomain: 'nomatch.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.StartupNoMatchedExpression);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for examplewithcookiename.com because it has a cookie name in the list (keepAllCookies: false)', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'examplewithcookiename.com',
        mainDomain: 'examplewithcookiename.com',
        name: 'in-cookie-names',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return true for examplewithcookiename.com because it does not have a cookie name in the list (keepAllCookies: false)', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'examplewithcookiename.com',
        mainDomain: 'examplewithcookiename.com',
        name: 'not-in-cookie-names',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.MatchedExpressionButNoCookieName);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for exampleWithCookieNameCleanAllCookiesTrue.com because of (keepAllCookies: true)', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'exampleWithCookieNameCleanAllCookiesTrue.com',
        mainDomain: 'exampleWithCookieNameCleanAllCookiesTrue.com',
        name: 'not-in-cookie-names',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return false for examplewithcookiename.com because it has a cookie name in the list (Startup)', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'examplewithcookiename.com',
        mainDomain: 'examplewithcookiename.com',
        name: 'in-cookie-names',
        storeId: 'firefox-container-1',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should return true for examplewithcookiename.com because it does not have a cookie name in the list (Startup)', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'examplewithcookiename.com',
        mainDomain: 'examplewithcookiename.com',
        name: 'not-in-cookie-names',
        storeId: 'firefox-container-1',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.StartupCleanupAndGreyList);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true for expired cookie if cleanExpiredCookies is enabled', () => {
      const cookieProperty = {
        ...mockCookie,
        expirationDate: 12345,
        session: false,
      };

      const result = isSafeToClean(
        expiredState,
        cookieProperty,
        cleanupProperties,
      );
      expect(result.reason).toBe(ReasonClean.ExpiredCookie);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return false for session cookie if cleanExpiredCookies is enabled', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'sub.google.com',
        mainDomain: 'google.com',
      };

      const result = isSafeToClean(expiredState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });

    it('should include cleanSiteData if expired cookie matched an expression', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'youtube.com',
        mainDomain: 'youtube.com',
        expirationDate: 12345,
        session: false,
      };
      const result = isSafeToClean(
        expiredState,
        cookieProperty,
        cleanupProperties,
      );
      expect(result.reason).toBe(ReasonClean.ExpiredCookie);
      expect(result.expression?.cleanSiteData).not.toBeUndefined();
    });

    it('should include cleanSiteData if expired cookie matched an expression on restart cleanup', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'youtube.com',
        mainDomain: 'youtube.com',
        expirationDate: 12345,
        session: false,
      };
      const result = isSafeToClean(expiredState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.ExpiredCookieRestart);
      expect(result.expression?.cleanSiteData).not.toBeUndefined();
    });

    it('reports ExpiredCookie (not the Restart variant) for an expired cookie on a greylisted expression during a startup run when greylist cleanup is off, so filterSiteData still honours that expression\'s cleanSiteData list', () => {
      const cookieProperty = {
        ...mockCookie,
        hostname: 'github.com',
        mainDomain: 'github.com',
        expirationDate: 12345,
        session: false,
      };
      const result = isSafeToClean(greylistOffExpiredState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.ExpiredCookie);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true if cookie was created through CAD with matching WHITE expression and at least one browsingData type for cleanup', () => {
      const cookieProperty = {
        ...mockCookie,
        name: CADCOOKIENAME,
        hostname: 'youtube.com',
        mainDomain: 'youtube.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.CADSiteDataCookie);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true if cookie was created through CAD with matching GREY expression and at least one browsingData type for cleanup and is browser restart', () => {
      const cookieProperty = {
        ...mockCookie,
        name: CADCOOKIENAME,
        hostname: 'google.com',
        mainDomain: 'google.com',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
        startup: true,
      });
      expect(result.reason).toBe(ReasonClean.CADSiteDataCookieRestart);
      expect(result.cleanCookie).toBe(true);
    });

    it('should return true if cookie was created through CAD with matching GREY expression and at least one browsingData type for instant cleanup (unchecked) but not during browser restart', () => {
      const cookieProperty = {
        ...mockCookie,
        name: CADCOOKIENAME,
        hostname: 'restart.clean',
        mainDomain: 'restart.clean',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonClean.CADSiteDataCookie);
      expect(result.cleanCookie).toBe(true);
    });
    it('should return false if cookie was created through CAD with matching GREY expression and none of the browsing data types are unchecked and is not browser restart', () => {
      const cookieProperty = {
        ...mockCookie,
        name: CADCOOKIENAME,
        hostname: 'restart.clean.all',
        mainDomain: 'restart.clean.all',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });
    it('should return false if cookie was created through CAD with matching GREY expression and an empty "cleanSiteData" array and is not browser restart', () => {
      const cookieProperty = {
        ...mockCookie,
        name: CADCOOKIENAME,
        hostname: 'another.restart.clean.all',
        mainDomain: 'another.restart.clean.all',
      };

      const result = isSafeToClean(sampleState, cookieProperty, {
        ...cleanupProperties,
      });
      expect(result.reason).toBe(ReasonKeep.MatchedExpression);
      expect(result.cleanCookie).toBe(false);
    });
  });

  describe('otherBrowsingDataCleanup()', () => {
    const ffState = {
      ...initialState,
      cache: {
        browserDetect: browserName.Firefox,
        browserVersion: '77',
        platformOs: 'desktop',
      },
    };
    const cacheState = {
      ...ffState,
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_CACHE]: {
          name: SettingID.CLEANUP_CACHE,
          value: true,
        },
      },
    };
    const indexedDBState = {
      ...ffState,
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_INDEXEDDB]: {
          name: SettingID.CLEANUP_INDEXEDDB,
          value: true,
        },
      },
    };
    const localStorageState = {
      ...ffState,
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_LOCALSTORAGE]: {
          name: SettingID.CLEANUP_LOCALSTORAGE,
          value: true,
        },
      },
    };
    const pluginDataState = {
      ...ffState,
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_PLUGINDATA]: {
          name: SettingID.CLEANUP_PLUGINDATA,
          value: true,
        },
      },
    };
    const serviceWorkersState = {
      ...ffState,
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_SERVICEWORKERS]: {
          name: SettingID.CLEANUP_SERVICEWORKERS,
          value: true,
        },
      },
    };

    beforeEach(() => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockResolvedValue(undefined as never);
    });

    it('should return empty object if no other browsingData cleanup setting was enabled.', async () => {
      await otherBrowsingDataCleanup(ffState, []);
      expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
    });

    describe('Cache', () => {
      it('should not call cleanSiteData for: Firefox 77, cacheCleanup true', async () => {
        await otherBrowsingDataCleanup(cacheState, []);
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 78, cacheCleanup false', async () => {
        await otherBrowsingDataCleanup(
          {
            ...ffState,
            cache: {
              ...ffState.cache,
              browserVersion: '78',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Firefox 78, cacheCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...cacheState,
            cache: {
              ...ffState.cache,
              browserVersion: '78',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });

      it('should call cleanSiteData for: Chrome, cacheCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...cacheState,
            cache: {
              browserDetect: browserName.Chrome,
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });

    describe('IndexedDB', () => {
      it('should not call cleanSiteData for: Firefox 76, indexedDBCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...indexedDBState,
            cache: {
              ...ffState.cache,
              browserVersion: '76',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 77, indexedDBCleanup false', async () => {
        await otherBrowsingDataCleanup(ffState, []);
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Firefox 77, indexedDBCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...indexedDBState,
            cache: {
              ...ffState.cache,
              browserVersion: '77',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });

      it('should call cleanSiteData for: Chrome, indexedDBCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...indexedDBState,
            cache: {
              browserDetect: browserName.Chrome,
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });

    describe('LocalStorage', () => {
      it('should not call cleanSiteData for: Firefox 57, localStorageCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...localStorageState,
            cache: {
              ...ffState.cache,
              browserVersion: '57',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 77, localStorageCleanup false', async () => {
        await otherBrowsingDataCleanup(ffState, []);
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Firefox 77, localStorageCleanup true', async () => {
        await otherBrowsingDataCleanup(localStorageState, []);
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });

      it('should call cleanSiteData for: Chrome, localStorageCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...indexedDBState,
            cache: {
              browserDetect: browserName.Chrome,
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });

    describe('PluginData', () => {
      it('should not call cleanSiteData for: Firefox 77, pluginDataCleanup true', async () => {
        await otherBrowsingDataCleanup(pluginDataState, []);
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 78, pluginDataCleanup false', async () => {
        await otherBrowsingDataCleanup(
          {
            ...ffState,
            cache: {
              ...ffState.cache,
              browserVersion: '78',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Firefox 77, pluginDataCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...pluginDataState,
            cache: {
              ...ffState.cache,
              browserVersion: '78',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });

      it('should call cleanSiteData for: Chrome, pluginDataCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...pluginDataState,
            cache: {
              browserDetect: browserName.Chrome,
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });

    describe('ServiceWorkers', () => {
      it('should not call cleanSiteData for: Firefox 76, serviceWorkersCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...serviceWorkersState,
            cache: {
              ...ffState.cache,
              browserVersion: '76',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 77, serviceWorkersCleanup false', async () => {
        await otherBrowsingDataCleanup(ffState, []);
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Firefox 77, serviceWorkersCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...serviceWorkersState,
            cache: {
              ...ffState.cache,
              browserVersion: '77',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });

      it('should call cleanSiteData for: Chrome, serviceWorkersCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...serviceWorkersState,
            cache: {
              browserDetect: browserName.Chrome,
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });

    const fileSystemsState = {
      ...ffState,
      cache: {
        browserDetect: browserName.Chrome,
      },
      settings: {
        ...initialState.settings,
        [SettingID.CLEANUP_FILESYSTEMS]: {
          name: SettingID.CLEANUP_FILESYSTEMS,
          value: true,
        },
      },
    };

    describe('FileSystems', () => {
      it('should not call cleanSiteData for: Chrome, fileSystemsCleanup false', async () => {
        await otherBrowsingDataCleanup(
          {
            ...ffState,
            cache: { browserDetect: browserName.Chrome },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should not call cleanSiteData for: Firefox 78, fileSystemsCleanup true', async () => {
        await otherBrowsingDataCleanup(
          {
            ...fileSystemsState,
            cache: {
              ...ffState.cache,
              browserVersion: '78',
            },
          },
          [],
        );
        expect(spyCleanupService.cleanSiteData).not.toHaveBeenCalled();
      });

      it('should call cleanSiteData for: Chrome, fileSystemsCleanup true', async () => {
        await otherBrowsingDataCleanup(fileSystemsState, []);
        expect(spyCleanupService.cleanSiteData).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('prepareCookie()', () => {
    it('should call all three relevant functions by default', () => {
      prepareCookie(mockCookie);
      expect(spyLib.prepareCookieDomain).toHaveBeenCalledTimes(1);
      expect(spyLib.getHostname).toHaveBeenCalledTimes(1);
      expect(spyLib.extractMainDomain).toHaveBeenCalledTimes(1);
    });

    it('should only call one function for all three properties if it is a local file', () => {
      const mockFileCookie = {
        ...mockCookie,
        domain: '',
        path: '/folder/file.html',
      };

      const result = prepareCookie(mockFileCookie);
      expect(spyLib.prepareCookieDomain).toHaveBeenCalledTimes(1);
      expect(spyLib.getHostname).not.toHaveBeenCalled();
      expect(spyLib.extractMainDomain).not.toHaveBeenCalled();

      expect(result.preparedCookieDomain).toBe('file:///folder/file.html');
      expect(result.hostname).toBe('file:///folder/file.html');
      expect(result.mainDomain).toBe('file:///folder/file.html');
    });

    it('should keep the cookie own host as hostname and expose the partition site separately', () => {
      const partitionedCookie = {
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: 'https://whosampled.com' },
      };

      const result = prepareCookie(partitionedCookie);

      // hostname/mainDomain always reflect the cookie's own host (used for
      // reporting); the partition site is exposed via dedicated fields and is
      // what the keep/delete decision keys on.
      expect(result.hostname).toBe('youtube.com');
      expect(result.mainDomain).toBe('youtube.com');
      expect(result.partitionHostname).toBe('whosampled.com');
      expect(result.partitionMainDomain).toBe('whosampled.com');
      // The removal target stays the cookie's own host.
      expect(result.preparedCookieDomain).toBe('https://youtube.com/');
    });

    it('should fall back to the host for a partitionKey without a top-level site', () => {
      const partitionedCookie = {
        ...mockCookie,
        domain: 'youtube.com',
        partitionKey: { topLevelSite: '' },
      };

      const result = prepareCookie(partitionedCookie);

      expect(result.hostname).toBe('youtube.com');
      expect(result.mainDomain).toBe('youtube.com');
      // No top-level site means no extra getHostname call beyond the host one.
      expect(spyLib.getHostname).toHaveBeenCalledTimes(1);
    });
  });

  describe('removeSiteData()', () => {
    it('should use hostnames for domains if removal is in firefox', async () => {
      await removeSiteData(
        sampleState,
        SiteDataType.CACHE,
        browserName.Firefox,
        ['test'],
        false,
      );
      expect(global.browser.browsingData.remove).toHaveBeenCalledWith(
        expect.objectContaining({ hostnames: ['test'] }),
        expect.any(Object),
      );
    });

    it('should use origins for domains if removal is in Chrome', async () => {
      await removeSiteData(
        sampleState,
        SiteDataType.CACHE,
        browserName.Chrome,
        ['test'],
        false,
      );
      expect(global.browser.browsingData.remove).toHaveBeenCalledWith(
        expect.objectContaining({ origins: ['test'] }),
        expect.any(Object),
      );
    });
    it('should return false if an error occurred', async () => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockRejectedValue(new Error('test') as never);
      expect(
        await removeSiteData(
          sampleState,
          SiteDataType.CACHE,
          browserName.Firefox,
          ['test'],
          false,
        ),
      ).toBe(false);
    });
    it('should return false if an error occurred, but not show the error notification if a non-error type is thrown (edge-case)', async () => {
      when(global.browser.browsingData.remove)
        .calledWith(expect.any(Object), expect.any(Object))
        .mockRejectedValue('error' as never);
      expect(
        await removeSiteData(
          sampleState,
          SiteDataType.CACHE,
          browserName.Firefox,
          ['test'],
          false,
        ),
      ).toBe(false);
      expect(spyLib.throwErrorNotification).not.toHaveBeenCalled();
    });

    it('should call browserDetect if one in cache is undefined', async () => {
      const spyBrowserDetect = jest.spyOn(global, 'browserDetect');
      await removeSiteData(
        sampleState,
        SiteDataType.CACHE,
        undefined,
        ['test'],
        false,
      );
      expect(spyBrowserDetect).toHaveBeenCalledTimes(1);
    });
  });

  describe('returnContainersOfOpenTabDomains()', () => {
    beforeEach(() => {
      when(global.browser.tabs.query)
        .calledWith(expect.any(Object))
        .mockResolvedValue([
          {
            cookieStoreId: 'firefox-default',
            url: 'https://google.com/search',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'http://facebook.com/search',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'http://sub.domain.com',
          },
          {
            cookieStoreId: 'firefox-default',
            url: 'moz-extension://test/settings/settings.html',
          },
          {
            cookieStoreId: 'firefox-container-1',
            url: 'https://sub.domain.com',
          },
          {
            cookieStoreId: 'firefox-container-1',
            discarded: true,
            url: 'https://discarded.net',
          },
          {
            // Chrome Query doesn't have cookieStoreId
            url: 'https://chrome.link',
          },
          {
            // Chrome Query doesn't have cookieStoreId
            incognito: true,
            url: 'https://incognitochrome.link',
          },
        ] as never);
    });

    it('should return empty object if ignoreOpenTabs is true and cleanDiscardedTabs is false', () => {
      return returnContainersOfOpenTabDomains(true, false).then((results) => {
        expect(Object.keys(results).length).toEqual(0);
        return Promise.resolve();
      });
    });

    it('should return empty object if ignoreOpenTabs is true and cleanDiscardedTabs is true', () => {
      return returnContainersOfOpenTabDomains(true, true).then((results) => {
        expect(Object.keys(results).length).toEqual(0);
        return Promise.resolve();
      });
    });

    it('sort tab query result accordingly, cleanDiscardedTabs is false', () => {
      return returnContainersOfOpenTabDomains(false, false).then((results) => {
        expect(Object.keys(results).length).toBe(4);

        expect(results['firefox-default']).toHaveLength(3);
        expect(results['firefox-default']).toEqual([
          'google.com',
          'facebook.com',
          'domain.com',
        ]);
        expect(results['firefox-container-1']).toHaveLength(2);
        expect(results['firefox-container-1']).toEqual([
          'domain.com',
          'discarded.net',
        ]);

        // Chrome Regular cookieStore.
        expect(results['0']).toHaveLength(1);
        expect(results['0']).toEqual(['chrome.link']);

        // Chrome Incognito cookieStore.
        expect(results['1']).toHaveLength(1);
        expect(results['1']).toEqual(['incognitochrome.link']);
        return Promise.resolve();
      });
    });

    it('should not have youtube.com in any containers, cleanDiscardedTabs is false', () => {
      return returnContainersOfOpenTabDomains(false, false).then((results) => {
        expect(
          results['firefox-default'] &&
            results['firefox-default'].includes('youtube.com'),
        ).toBe(false);
        expect(
          results['firefox-container-1'] &&
            results['firefox-container-1'].includes('youtube.com'),
        ).toBe(false);
        expect(results['0'] && results['0'].includes('youtube.com')).toBe(
          false,
        );
        expect(results['1'] && results['1'].includes('youtube.com')).toBe(
          false,
        );
        return Promise.resolve();
      });
    });

    it('should not have discarded.net in firefox-container-1/Personal when cleanDiscardedTabs is true', () => {
      return returnContainersOfOpenTabDomains(false, true).then((results) => {
        expect(
          results['firefox-container-1'] &&
            results['firefox-container-1'].includes('discarded.net'),
        ).toBe(false);
        return Promise.resolve();
      });
    });

    it('should keep discarded.net in firefox-container-1/Personal when cleanDiscardedTabs is true but startup is true', () => {
      return returnContainersOfOpenTabDomains(false, true, true).then(
        (results) => {
          expect(results['firefox-container-1']).toContain('discarded.net');
          return Promise.resolve();
        },
      );
    });
  });
});
