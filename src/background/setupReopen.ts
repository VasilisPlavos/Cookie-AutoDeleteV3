/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import { Store } from 'redux';

import { ReduxAction, ReduxConstants } from '../typings/ReduxConstants';

/** One reminder for a user who closed the choice page without choosing. */
export async function reopenSetupOnStartup(
  store: Store<State, ReduxAction>,
): Promise<void> {
  const { pending, reopenOnStartup } = store.getState().setup;
  if (!pending || !reopenOnStartup) return;
  store.dispatch({ type: ReduxConstants.SETUP_REOPENED });
  await browser.runtime.openOptionsPage();
}
