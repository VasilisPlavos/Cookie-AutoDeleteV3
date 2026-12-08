/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import * as React from 'react';
import { connect } from 'react-redux';

import { completeSetupFromPage } from '../../../services/SetupService';
import SetupPicker from './SetupPicker';

interface Props {
  cache: CacheMap;
}

const Setup: React.FunctionComponent<Props> = ({ cache }) => {
  const [choosing, setChoosing] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  const onComplete = (keep: string[]) => {
    setFailed(false);
    completeSetupFromPage(keep, () => window.location.reload()).catch(() =>
      setFailed(true),
    );
  };

  const error = failed && (
    <div className="alert alert-danger" role="alert">
      {browser.i18n.getMessage('setupSaveError')}
    </div>
  );

  if (choosing) {
    return (
      <div>
        <SetupPicker
          cache={cache}
          onBack={() => setChoosing(false)}
          onKeep={onComplete}
        />
        {error}
      </div>
    );
  }

  const option = (
    titleKey: string,
    descriptionKey: string,
    onClick: () => void,
  ) => (
    <div className="card mb-3">
      <div className="card-body">
        <h2 className="h4 card-title">{browser.i18n.getMessage(titleKey)}</h2>
        <p className="card-text">{browser.i18n.getMessage(descriptionKey)}</p>
        <button type="button" className="btn btn-primary" onClick={onClick}>
          {browser.i18n.getMessage(titleKey)}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <h1>{browser.i18n.getMessage('welcomeText')}</h1>
      <div className="alert alert-warning" role="alert">
        {browser.i18n.getMessage('setupRequiredText')}
      </div>
      {option('setupCleanAllTitle', 'setupCleanAllDescription', () =>
        onComplete([]),
      )}
      {option('setupChooseTitle', 'setupChooseDescription', () =>
        setChoosing(true),
      )}
      {error}
    </div>
  );
};

const mapStateToProps = (state: State) => ({ cache: state.cache });

export default connect(mapStateToProps)(Setup);
