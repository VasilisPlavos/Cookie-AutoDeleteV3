/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import * as React from 'react';

const SetupPending: React.FunctionComponent = () => (
  <div className="p-3 text-center">
    <div className="alert alert-warning" role="alert">
      {browser.i18n.getMessage('setupPendingText')}
    </div>
    <button
      type="button"
      className="btn btn-primary"
      onClick={async () => {
        await browser.runtime.openOptionsPage();
        window.close();
      }}
    >
      {browser.i18n.getMessage('setupFinishText')}
    </button>
  </div>
);

export default SetupPending;
