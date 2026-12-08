/**
 * Copyright (c) 2017-2022 Kenny Do and CAD Team (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/graphs/contributors)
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

import AlarmEvents from './AlarmEvents';
import {
  checkIfProtected,
  showNumberOfCookiesInIcon,
} from './BrowserActionService';
import {
  CADCOOKIENAME,
  cadLog,
  createPartialTabInfo,
  extractMainDomain,
  getAllCookiesForDomain,
  getHostname,
  getSetting,
  isAWebpage,
  PRIVATE_STORE_IDS,
} from './Libs';
import { addDomainToCleanUI } from '../redux/Actions';
import StoreUser from './StoreUser';

export default class TabEvents extends StoreUser {
  public static onTabDiscarded(
    tabId: number,
    changeInfo: browser.tabs.TabChangeInfo,
    tab: browser.tabs.Tab,
  ): void {
    if (getSetting(StoreUser.store.getState(), SettingID.CLEAN_DISCARDED)) {
      const debug = getSetting(
        StoreUser.store.getState(),
        SettingID.DEBUG_MODE,
      ) as boolean;
      const partialTabInfo = createPartialTabInfo(tab);
      // Truncate ChangeInfo.favIconUrl as we have no use for it in debug.
      if (changeInfo.favIconUrl && debug) {
        changeInfo.favIconUrl = '***';
      }
      if (changeInfo.discarded || tab.discarded) {
        cadLog(
          {
            msg: 'TabEvents.onTabDiscarded: Tab was discarded.  Executing cleanFromTabEvents',
            x: { tabId, changeInfo, partialTabInfo },
          },
          debug,
        );
        TabEvents.cleanFromTabEvents();
      } else {
        cadLog(
          {
            msg: 'TabEvents.onTabDiscarded:  Tab was not discarded.',
            x: { tabId, changeInfo, partialTabInfo },
          },
          debug,
        );
      }
    }
  }
  public static onTabUpdate(
    tabId: number,
    changeInfo: browser.tabs.TabChangeInfo,
    tab: browser.tabs.Tab,
  ): void {
    if (tab.status === 'complete') {
      const debug = getSetting(
        StoreUser.store.getState(),
        SettingID.DEBUG_MODE,
      ) as boolean;
      const partialTabInfo = createPartialTabInfo(tab);
      // Truncate ChangeInfo.favIconUrl as we have no use for it in debug.
      if (changeInfo.favIconUrl && debug) {
        changeInfo.favIconUrl = '***';
      }
      if (!TabEvents.onTabUpdateDelay) {
        TabEvents.onTabUpdateDelay = true;
        cadLog(
          {
            msg: 'TabEvents.onTabUpdate: action delay has been set for ~750 ms.',
            x: { tabId, changeInfo, partialTabInfo },
          },
          debug,
        );
        setTimeout(() => {
          cadLog(
            {
              msg: 'TabEvents.onTabUpdate: actions will now commence.',
              x: { tabId, changeInfo, partialTabInfo },
            },
            debug,
          );
          TabEvents.getAllCookieActions(tab);
          TabEvents.onTabUpdateDelay = false;
          cadLog(
            {
              msg: 'TabEvents.onTabUpdate: actions have been processed and flag cleared.',
            },
            debug,
          );
        }, 750);
      } else {
        cadLog(
          {
            msg: 'TabEvents.onTabUpdate: actions delay is pending already.',
            x: { tabId, changeInfo, partialTabInfo },
          },
          debug,
        );
      }
    }
  }

  public static onDomainChange(
    tabId: number,
    changeInfo: browser.tabs.TabChangeInfo,
    tab: browser.tabs.Tab,
  ): void {
    const debug = getSetting(
      StoreUser.store.getState(),
      SettingID.DEBUG_MODE,
    ) as boolean;
    if (tab.status === 'complete') {
      const partialTabInfo = createPartialTabInfo(tab);
      const mainDomain = extractMainDomain(getHostname(tab.url));
      // Truncate ChangeInfo.favIconUrl as we have no use for it in debug.
      if (changeInfo.favIconUrl && debug) {
        changeInfo.favIconUrl = '***';
      }
      if (TabEvents.tabToDomain[tabId] === undefined && mainDomain !== '') {
        cadLog(
          {
            msg: 'TabEvents.onDomainChange: First mainDomain set.',
            x: { tabId, changeInfo, mainDomain, partialTabInfo },
          },
          debug,
        );
        TabEvents.tabToDomain[tabId] = mainDomain;
      } else if (
        TabEvents.tabToDomain[tabId] !== mainDomain &&
        (mainDomain !== '' ||
          tab.url === 'about:blank' ||
          tab.url === 'about:home' ||
          tab.url === 'about:newtab' ||
          tab.url === 'chrome://newtab/')
      ) {
        const oldMainDomain = TabEvents.tabToDomain[tabId];
        TabEvents.tabToDomain[tabId] = mainDomain;
        if (
          getSetting(StoreUser.store.getState(), SettingID.CLEAN_DOMAIN_CHANGE)
        ) {
          if (oldMainDomain === '') {
            cadLog(
              {
                msg: 'TabEvents.onDomainChange: mainDomain has changed, but previous domain may have been a blank or new tab.  Not executing domainChangeCleanup',
                x: { tabId, changeInfo, partialTabInfo },
              },
              debug,
            );
            return;
          }
          cadLog(
            {
              msg: 'TabEvents.onDomainChange: mainDomain has changed.  Executing domainChangeCleanup',
              x: {
                tabId,
                changeInfo,
                oldMainDomain,
                mainDomain,
                partialTabInfo,
              },
            },
            debug,
          );
          TabEvents.cleanFromTabEvents();
        } else {
          cadLog(
            {
              msg: 'TabEvents.onDomainChange: mainDomain has changed, but cleanOnDomainChange is not enabled.  Not cleaning.',
              x: {
                tabId,
                changeInfo,
                oldMainDomain,
                mainDomain,
                partialTabInfo,
              },
            },
            debug,
          );
        }
      } else {
        cadLog(
          {
            msg: 'TabEvents.onDomainChange: mainDomain has not changed yet.',
            x: { tabId, changeInfo, mainDomain, partialTabInfo },
          },
          debug,
        );
      }
    }
  }

  public static onDomainChangeRemove(
    tabId: number,
    removeInfo: {
      windowId: number;
      isWindowClosing: boolean;
    },
  ): void {
    cadLog(
      {
        msg: 'TabEvents.onDomainChangeRemove: Tab was closed.  Removing old tabToDomain info.',
        x: { tabId, mainDomain: TabEvents.tabToDomain[tabId], removeInfo },
      },
      getSetting(StoreUser.store.getState(), SettingID.DEBUG_MODE) as boolean,
    );
    delete TabEvents.tabToDomain[tabId];
  }

  public static cleanFromTabEvents = async (): Promise<void> => {
    const debug = getSetting(
      StoreUser.store.getState(),
      SettingID.DEBUG_MODE,
    ) as boolean;
    if (getSetting(StoreUser.store.getState(), SettingID.ACTIVE_MODE)) {
      const alarm = await browser.alarms.get('activeModeAlarm');
      if (!alarm || (alarm.name && alarm.name !== 'activeModeAlarm')) {
        cadLog(
          {
            msg: 'TabEvents.cleanFromTabEvents:  No Alarms detected.  Creating alarm for cleaning...',
          },
          debug,
        );
        await AlarmEvents.createActiveModeAlarm();
      } else {
        cadLog(
          {
            msg: 'TabEvents.cleanFromTabEvents:  An alarm for cleaning was created already.  Cleaning will commence soon.',
            x: alarm,
          },
          debug,
        );
      }
    }
  };

  public static getAllCookieActions = async (
    tab: browser.tabs.Tab,
  ): Promise<void> => {
    if (!tab.url || tab.url === '') return;
    if (tab.url.startsWith('about:') || tab.url.startsWith('chrome:')) return;
    const debug = getSetting(
      StoreUser.store.getState(),
      SettingID.DEBUG_MODE,
    ) as boolean;
    const partialTabInfo = createPartialTabInfo(tab);
    const cookies = await getAllCookiesForDomain(
      StoreUser.store.getState(),
      tab,
    );

    if (!cookies) {
      cadLog(
        {
          msg: 'TabEvents.getAllCookieActions: Libs.getAllCookiesForDomain returned undefined.  Skipping Cookie Actions.',
          x: { partialTabInfo },
        },
        debug,
      );
      return;
    }

    const internalCookies = cookies.filter((c) => {
      return c.name === CADCOOKIENAME;
    });

    const siteDataCleanupEnabled = (getSetting(
      StoreUser.store.getState(),
      SettingID.CLEANUP_CACHE,
    ) ||
      getSetting(StoreUser.store.getState(), SettingID.CLEANUP_INDEXEDDB) ||
      getSetting(StoreUser.store.getState(), SettingID.CLEANUP_LOCALSTORAGE) ||
      getSetting(StoreUser.store.getState(), SettingID.CLEANUP_PLUGINDATA) ||
      getSetting(StoreUser.store.getState(), SettingID.CLEANUP_FILESYSTEMS) ||
      getSetting(
        StoreUser.store.getState(),
        SettingID.CLEANUP_SERVICEWORKERS,
      )) as boolean;

    const effectiveStoreId = tab.cookieStoreId || (tab.incognito ? '1' : '0');
    if (
      siteDataCleanupEnabled &&
      isAWebpage(tab.url) &&
      !tab.url.startsWith('file:') &&
      !PRIVATE_STORE_IDS.includes(effectiveStoreId)
    ) {
      const registryHostname = getHostname(tab.url);
      if (
        registryHostname.trim() !== '' &&
        !StoreUser.store.getState().domainsToClean.includes(registryHostname)
      ) {
        StoreUser.store.dispatch(addDomainToCleanUI(registryHostname));
      }
    }

    const cookieLength = cookies.length - internalCookies.length;
    if (cookies.length !== cookieLength) {
      cadLog(
        {
          msg: 'TabEvents.getAllCookieActions:  New Cookie Count after filtering out cookie set by extension',
          x: { preFilterCount: cookies.length, newCookieCount: cookieLength },
        },
        debug,
      );
    }
    cadLog(
      {
        msg: 'TabEvents.getAllCookieActions: executing checkIfProtected to update Icons and Title.',
      },
      debug,
    );
    await checkIfProtected(StoreUser.store.getState(), tab, cookieLength);

    // Exclude Firefox Android for browser icons and badge texts
    if (
      getSetting(StoreUser.store.getState(), SettingID.NUM_COOKIES_ICON) &&
      (StoreUser.store.getState().cache.platformOs || '') !== 'android'
    ) {
      cadLog(
        {
          msg: 'TabEvents.getAllCookieActions: executing showNumberOfCookiesInIcon.',
        },
        debug,
      );
      showNumberOfCookiesInIcon(tab, cookieLength);
    }
  };
  public static async refreshAllTabs(): Promise<void> {
    const tabs = await browser.tabs.query({ windowType: 'normal' });
    for (const tab of tabs) {
      await TabEvents.getAllCookieActions(tab);
    }
  }

  // Switching to a tab is the only moment a stale per-tab icon becomes visible:
  // list edits repaint just the active tab, so a tab that was in the background
  // when its list membership changed still shows the old colour.
  public static onTabActivated = async (activeInfo: {
    tabId: number;
    windowId: number;
  }): Promise<void> => {
    const debug = getSetting(
      StoreUser.store.getState(),
      SettingID.DEBUG_MODE,
    ) as boolean;
    let tab: browser.tabs.Tab;
    try {
      tab = await browser.tabs.get(activeInfo.tabId);
    } catch (err) {
      cadLog(
        {
          msg: 'TabEvents.onTabActivated: tab no longer exists.',
          type: 'warn',
          x: { activeInfo, err: `${err as Error}` },
        },
        debug,
      );
      return;
    }
    await checkIfProtected(StoreUser.store.getState(), tab);
  };

  // Add a delay to prevent multiple spawns of the browsingDataCleanup cookie
  protected static onTabUpdateDelay = false;

  protected static tabToDomain: { [key: number]: string } = {};
}
