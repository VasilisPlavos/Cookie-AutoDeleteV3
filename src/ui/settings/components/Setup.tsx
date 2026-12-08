/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import * as React from 'react';
import { connect } from 'react-redux';
import { Dispatch } from 'redux';

import { completeSetupUI } from '../../../redux/Actions';
import { ReduxAction } from '../../../typings/ReduxConstants';
import SetupPicker from './SetupPicker';

interface Props {
  cache: CacheMap;
  onComplete: (keep: string[]) => void;
}

const Setup: React.FunctionComponent<Props> = ({ cache, onComplete }) => {
  const [choosing, setChoosing] = React.useState(false);

  if (choosing) {
    return (
      <SetupPicker
        cache={cache}
        onBack={() => setChoosing(false)}
        onKeep={onComplete}
      />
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
    </div>
  );
};

const mapStateToProps = (state: State) => ({ cache: state.cache });

const mapDispatchToProps = (dispatch: Dispatch<ReduxAction>) => ({
  onComplete(keep: string[]) {
    dispatch(completeSetupUI({ keep }));
  },
});

export default connect(mapStateToProps, mapDispatchToProps)(Setup);
