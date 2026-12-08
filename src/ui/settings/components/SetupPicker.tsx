/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */
import * as React from 'react';

import {
  addPartitionKeyForRead,
  returnOptionalCookieAPIAttributes,
} from '../../../services/Libs';
import {
  buildPickerRows,
  PickerRow,
  toExpressions,
  toPickerInput,
} from '../../../services/SetupService';

const MAX_SEARCH_RESULTS = 50;

interface Props {
  cache: CacheMap;
  onBack: () => void;
  onKeep: (expressions: string[]) => void;
}

type Rows = ReturnType<typeof buildPickerRows>;

const SetupPicker: React.FunctionComponent<Props> = ({
  cache,
  onBack,
  onKeep,
}) => {
  const [rows, setRows] = React.useState<Rows | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(
    new Set(),
  );
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const load = async () => {
      const cookies = await browser.cookies.getAll(
        addPartitionKeyForRead(
          cache,
          returnOptionalCookieAPIAttributes({ cache }, {}),
        ),
      );
      const tabs = await browser.tabs.query({ windowType: 'normal' });
      const { cookieDomains, tabUrls } = toPickerInput(cookies, tabs);
      const found = buildPickerRows(cookieDomains, tabUrls);
      setSelected(
        new Set(found.open.concat(found.known).map((row) => row.label)),
      );
      setRows(found);
    };
    load().catch(() => setFailed(true));
  }, []);

  const toggle = (label: string) => {
    const next = new Set(selected);
    if (!next.delete(label)) next.add(label);
    setSelected(next);
  };

  const checkbox = (row: PickerRow) => (
    <div className="form-check" key={row.label}>
      <label className="form-check-label">
        <input
          type="checkbox"
          className="form-check-input"
          checked={selected.has(row.label)}
          onChange={() => toggle(row.label)}
        />
        {row.label}
        {row.domains.length > 1 && (
          <small className="text-muted"> ({row.domains.join(', ')})</small>
        )}
      </label>
    </div>
  );

  const group = (titleKey: string, groupRows: PickerRow[]) =>
    groupRows.length > 0 && (
      <fieldset className="mb-3">
        <legend className="h5">{browser.i18n.getMessage(titleKey)}</legend>
        {groupRows.map(checkbox)}
      </fieldset>
    );

  const needle = query.trim().toLowerCase();
  const searchResults = rows
    ? rows.other
        .filter(
          (row) =>
            !selected.has(row.label) &&
            needle !== '' &&
            row.label.includes(needle),
        )
        .slice(0, MAX_SEARCH_RESULTS)
    : [];
  const all = rows ? rows.open.concat(rows.known, rows.other) : [];

  return (
    <div>
      <button type="button" className="btn btn-link px-0" onClick={onBack}>
        &larr; {browser.i18n.getMessage('setupBackText')}
      </button>
      <h2>{browser.i18n.getMessage('setupChooseTitle')}</h2>
      <p>{browser.i18n.getMessage('setupChooseDescription')}</p>

      {failed && (
        <div className="alert alert-danger" role="alert">
          {browser.i18n.getMessage('setupReadError')}
        </div>
      )}

      {rows && (
        <div>
          {group('setupOpenNowText', rows.open)}
          {group('setupKnownText', rows.known)}
          <fieldset className="mb-3">
            <legend className="h5">
              {browser.i18n.getMessage('setupSearchText')}
            </legend>
            <input
              type="search"
              className="form-control mb-2"
              aria-label={browser.i18n.getMessage('setupSearchText')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {rows.other.filter((row) => selected.has(row.label)).map(checkbox)}
            {searchResults.map(checkbox)}
          </fieldset>
        </div>
      )}

      <p>{browser.i18n.getMessage('setupDeleteNote')}</p>
      <button
        type="button"
        className="btn btn-primary"
        disabled={!rows}
        onClick={() =>
          onKeep(toExpressions(all.filter((row) => selected.has(row.label))))
        }
      >
        {browser.i18n.getMessage('setupKeepButton')}
      </button>
    </div>
  );
};

export default SetupPicker;
