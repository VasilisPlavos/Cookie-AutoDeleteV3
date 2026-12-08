/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT
 */

import { Store } from 'redux';
import { initialState } from '../../src/redux/State';
// tslint:disable-next-line: import-name
import createStore from '../../src/redux/Store';
import {
  applySetupBadge,
  showNumberOfCookiesInIcon,
} from '../../src/services/BrowserActionService';
import {
  cleanCookiesOperation,
  clearCookiesForThisDomain,
  clearSiteDataForThisDomain,
} from '../../src/services/CleanupService';
import ContextMenuEvents from '../../src/services/ContextMenuEvents';
import SettingService from '../../src/services/SettingService';
import StoreUser from '../../src/services/StoreUser';
import TabEvents from '../../src/services/TabEvents';
import { ReduxAction, ReduxConstants } from '../../src/typings/ReduxConstants';

class TestContextMenuEvents extends ContextMenuEvents {
  public static setIsInitialized(value: boolean) {
    ContextMenuEvents.isInitialized = value;
  }
}

const pendingState: State = {
  ...initialState,
  setup: { pending: true, reopenOnStartup: true },
};
const store: Store<State, ReduxAction> = createStore(pendingState);
StoreUser.init(store);

const tab = {
  id: 7,
  url: 'https://example.com/',
  cookieStoreId: 'firefox-default',
} as browser.tabs.Tab;

describe('while setup is pending', () => {
  it('cleanup deletes nothing', async () => {
    expect(
      await cleanCookiesOperation(pendingState, {
        startup: false,
        ignoreOpenTabs: true,
      }),
    ).toBeUndefined();
    expect(await clearCookiesForThisDomain(pendingState, tab)).toBe(false);
    expect(
      await clearSiteDataForThisDomain(pendingState, 'All', 'example.com'),
    ).toBe(false);

    expect(global.browser.cookies.remove).not.toHaveBeenCalled();
    expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
  });

  it('turning on a site data option wipes nothing', async () => {
    SettingService.init();
    store.dispatch({
      type: ReduxConstants.UPDATE_SETTING,
      payload: { name: SettingID.CLEANUP_LOCALSTORAGE, value: true },
    });
    global.browser.tabs.query.mockResolvedValue([] as never);

    await SettingService.onSettingsChange();

    expect(global.browser.browsingData.remove).not.toHaveBeenCalled();
  });

  it('the badge shows "!" instead of the cookie count', () => {
    showNumberOfCookiesInIcon(tab, 12);
    expect(global.browser.action.setBadgeText).toHaveBeenCalledWith({
      tabId: 7,
      text: '!',
    });
  });

  it('the badge is set globally and per tab, and cleared afterwards', async () => {
    global.browser.tabs.query.mockResolvedValue([{ id: 7 }] as never);

    await applySetupBadge(true);
    expect(global.browser.action.setBadgeText).toHaveBeenCalledWith({
      text: '!',
    });
    expect(global.browser.action.setBadgeText).toHaveBeenCalledWith({
      tabId: 7,
      text: '!',
    });

    await applySetupBadge(false);
    expect(global.browser.action.setBadgeText).toHaveBeenCalledWith({
      tabId: 7,
      text: '',
    });
  });

  it('one closed tab does not stop the badge update of the others', async () => {
    global.browser.tabs.query.mockResolvedValue([{ id: 1 }, { id: 2 }] as never);
    global.browser.action.setBadgeText.mockImplementation((async (d: {
      tabId?: number;
    }) => {
      if (d.tabId === 1) throw new Error('No tab with id: 1');
    }) as never);

    await applySetupBadge(false);

    expect(global.browser.action.setBadgeText).toHaveBeenCalledWith({
      tabId: 2,
      text: '',
    });
    global.browser.action.setBadgeText.mockReset();
  });

  it('cookie counts are recalculated for every open tab', async () => {
    const tabs = [{ id: 1 }, { id: 2 }];
    global.browser.tabs.query.mockResolvedValue(tabs as never);
    const spy = jest
      .spyOn(TabEvents, 'getAllCookieActions' as never)
      .mockResolvedValue(undefined as never);

    await TabEvents.refreshAllTabs();

    expect(spy.mock.calls).toEqual([[tabs[0]], [tabs[1]]]);
    spy.mockRestore();
  });

  it('the context menu cannot toggle Active Mode', async () => {
    const before = store.getState().settings;
    await ContextMenuEvents.onContextMenuClicked(
      {
        menuItemId: ContextMenuEvents.MenuID.ACTIVE_MODE,
        checked: false,
        wasChecked: true,
      } as browser.contextMenus.OnClickData,
      tab,
    );
    expect(store.getState().settings).toBe(before);
  });

  it('a menu item missing during a rebuild is not an unhandled error', async () => {
    TestContextMenuEvents.setIsInitialized(true);
    global.browser.contextMenus.update.mockImplementation((() =>
      Promise.reject(new Error('Cannot find menu item'))) as never);

    ContextMenuEvents.applySetupState();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(global.browser.contextMenus.update).toHaveBeenCalledTimes(4);
    global.browser.contextMenus.update.mockReset();
  });

  it('the context menu greys out cleaning until setup is done', () => {
    TestContextMenuEvents.setIsInitialized(true);
    const ids = [
      ContextMenuEvents.MenuID.PARENT_CLEAN,
      ContextMenuEvents.MenuID.CLEAN,
      ContextMenuEvents.MenuID.CLEAN_OPEN,
      ContextMenuEvents.MenuID.ACTIVE_MODE,
    ];

    ContextMenuEvents.applySetupState();
    ids.forEach((id) =>
      expect(global.browser.contextMenus.update).toHaveBeenCalledWith(id, {
        enabled: false,
      }),
    );

    store.dispatch({ type: ReduxConstants.FINISH_SETUP });
    ContextMenuEvents.applySetupState();
    ids.forEach((id) =>
      expect(global.browser.contextMenus.update).toHaveBeenCalledWith(id, {
        enabled: true,
      }),
    );
  });
});
