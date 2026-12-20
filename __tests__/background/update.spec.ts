/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import { handleExtensionUpdate } from '../../src/background/update';
import { initialState } from '../../src/redux/State';
import { ReduxConstants } from '../../src/typings/ReduxConstants';

const storeWithCounter = (total: number) => {
  const state: State = { ...initialState, cookieDeletedCounterTotal: total };
  return {
    dispatch: jest.fn(),
    getState: () => state,
  };
};

describe('handleExtensionUpdate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps the deleted cookies counter on update', async () => {
    const store = storeWithCounter(1234);

    await handleExtensionUpdate(store as never);

    expect(store.dispatch).not.toHaveBeenCalledWith({
      type: ReduxConstants.RESET_COOKIE_DELETED_COUNTER,
    });
  });

  it('still validates settings and opens What’s New', async () => {
    const store = storeWithCounter(0);

    await handleExtensionUpdate(store as never);

    expect(store.dispatch).toHaveBeenCalledTimes(1);
    expect(global.browser.runtime.openOptionsPage).toHaveBeenCalledTimes(1);
  });
});
