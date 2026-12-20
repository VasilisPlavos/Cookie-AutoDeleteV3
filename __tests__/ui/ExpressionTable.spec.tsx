/**
 * @jest-environment jsdom
 */
import { render, unmountComponentAtNode } from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import ExpressionTable from '../../src/ui/common_components/ExpressionTable';

jest.mock('../../src/ui/common_components/ExpressionOptions', () => () => null);
// shortid's browser build is ESM, which jest cannot require under jsdom.
jest.mock('shortid', () => ({ generate: () => 'id' }));

const Table = (ExpressionTable as any).WrappedComponent;
const rule: Expression = {
  expression: 'example.com',
  id: 'r1',
  listType: ListType.WHITE,
  storeId: 'default',
};

describe('ExpressionTable editing', () => {
  const onUpdateExpression = jest.fn();
  let container: HTMLDivElement;

  const editor = () =>
    container.querySelector('textarea') as HTMLTextAreaElement;
  const typeAndSave = (value: string) => {
    act(() => {
      Simulate.change(editor(), { target: { value } } as any);
    });
    act(() => {
      Simulate.keyDown(editor(), { key: 'Enter' });
    });
  };

  beforeEach(() => {
    (global.browser.i18n.getMessage as jest.Mock).mockImplementation(
      (key: string) => key,
    );
    container = document.body.appendChild(document.createElement('div'));
    act(() => {
      render(
        <Table
          expressions={[rule]}
          expressionColumnTitle="Expression"
          storeId="default"
          emptyElement={<span />}
          onRemoveExpression={jest.fn()}
          onUpdateExpression={onUpdateExpression}
        />,
        container,
      );
    });
    act(() => {
      Simulate.click(
        container.querySelector('[title="editExpressionText"]') as Element,
      );
    });
  });

  afterEach(() => {
    unmountComponentAtNode(container);
    container.remove();
  });

  it('rejects two pasted lines instead of joining them', () => {
    typeAndSave('a.com\nb.com');
    expect(onUpdateExpression).not.toHaveBeenCalled();
    expect(editor().value).toBe('a.com b.com');
  });

  it('saves the value without surrounding spaces and line breaks', () => {
    typeAndSave('\r\n  b.com  \r\n');
    expect(onUpdateExpression).toHaveBeenCalledWith({
      ...rule,
      expression: 'b.com',
    });
  });
});
