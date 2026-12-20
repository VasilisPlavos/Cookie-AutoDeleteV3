/**
 * Copyright (c) 2017-2026 Kenny Do and CAD Team (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/graphs/contributors)
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import { Store } from 'redux';

import { validateSettings } from '../redux/Actions';
import { ReduxAction } from '../typings/ReduxConstants';
import { openWhatsNewOnUpdate } from './whatsNew';

export async function handleExtensionUpdate(
  store: Store<State, ReduxAction>,
): Promise<void> {
  store.dispatch<any>(validateSettings());
  await openWhatsNewOnUpdate(store.getState());
}
