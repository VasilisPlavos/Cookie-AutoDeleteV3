/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT
 */

import { reopenSetupOnStartup } from '../../src/background/setupReopen';
import { initialState } from '../../src/redux/State';
// tslint:disable-next-line: import-name
import createStore from '../../src/redux/Store';

describe('reopenSetupOnStartup', () => {
  it('opens the choice page at one startup only', async () => {
    const store = createStore({
      ...initialState,
      setup: { pending: true, reopenOnStartup: true },
    });

    await reopenSetupOnStartup(store);
    await reopenSetupOnStartup(store);

    expect(global.browser.runtime.openOptionsPage).toHaveBeenCalledTimes(1);
    expect(store.getState().setup.pending).toBe(true);
  });

  it('does nothing once set up', async () => {
    await reopenSetupOnStartup(createStore(initialState));
    expect(global.browser.runtime.openOptionsPage).not.toHaveBeenCalled();
  });
});
