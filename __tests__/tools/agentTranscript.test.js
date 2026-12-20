const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  parseTranscript,
  lastAnswer,
  userTurns,
  findTranscript,
  run,
} = require('../../.claude/skills/github-issues-ranker/agent-transcript');

const text = (value) => ({ type: 'text', text: value });
const assistant = (content, extra = {}) => ({
  type: 'assistant',
  message: { content },
  ...extra,
});
const user = (content, extra = {}) => ({
  type: 'user',
  message: { content },
  ...extra,
});
const queued = (prompt) => ({
  type: 'attachment',
  attachment: { type: 'queued_command', prompt },
});
const jsonl = (entries) => entries.map((entry) => JSON.stringify(entry)).join('\n');

describe('parseTranscript', () => {
  it('skips blank lines and a last line that is still being written', () => {
    const transcript = `${JSON.stringify({ a: 1 })}\n\n${JSON.stringify({ b: 2 })}\n{"type":"ass`;
    expect(parseTranscript(transcript)).toEqual([{ a: 1 }, { b: 2 }]);
  });
});

describe('lastAnswer', () => {
  it('returns the text of the last assistant entry', () => {
    const entries = [assistant([text('first')]), assistant([text('second')])];
    expect(lastAnswer(entries)).toBe('second');
  });

  it('skips a last entry that only calls a tool', () => {
    const entries = [
      assistant([text('done')]),
      assistant([{ type: 'tool_use', name: 'Bash' }]),
    ];
    expect(lastAnswer(entries)).toBe('done');
  });

  it('ignores sidechain entries', () => {
    const entries = [
      assistant([text('main answer')]),
      assistant([text('subagent chatter')], { isSidechain: true }),
    ];
    expect(lastAnswer(entries)).toBe('main answer');
  });

  it('joins the text blocks of one entry with a newline', () => {
    expect(lastAnswer([assistant([text('one'), text('two')])])).toBe('one\ntwo');
  });

  it('returns null when the agent has written no text', () => {
    expect(lastAnswer([user('brief'), assistant([{ type: 'tool_use' }])])).toBeNull();
  });
});

describe('userTurns', () => {
  it('drops the first turn, which is the brief', () => {
    const entries = [user('brief'), user('use the baseline'), user('delete crowdin.yml')];
    expect(userTurns(entries)).toEqual(['use the baseline', 'delete crowdin.yml']);
  });

  it('skips meta, sidechain, command and skill entries', () => {
    const entries = [
      user('brief'),
      user('meta', { isMeta: true }),
      user('side', { isSidechain: true }),
      user('<command-name>/exit</command-name>'),
      user('Base directory for this skill: x'),
      user('   '),
      user('typed by the maintainer'),
    ];
    expect(userTurns(entries)).toEqual(['typed by the maintainer']);
  });

  it('accepts content as a string or as a list of blocks', () => {
    const entries = [user('brief'), user([text('from blocks'), { type: 'image' }])];
    expect(userTurns(entries)).toEqual(['from blocks']);
  });

  it('includes what was typed while the agent was working', () => {
    const entries = [
      user('brief'),
      queued('stop and report first'),
      user('typed when idle'),
    ];
    expect(userTurns(entries)).toEqual(['stop and report first', 'typed when idle']);
  });

  it('skips queued task notifications and prompts that are not text', () => {
    const entries = [
      user('brief'),
      queued('<task-notification>done</task-notification>'),
      queued([text('block prompt')]),
    ];
    expect(userTurns(entries)).toEqual([]);
  });
});

describe('findTranscript and run', () => {
  let root;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-transcript-'));
    fs.mkdirSync(path.join(root, 'project-a'));
    fs.mkdirSync(path.join(root, 'project-b'));
    fs.writeFileSync(path.join(root, 'project-a', 'other.jsonl'), '');
    fs.writeFileSync(
      path.join(root, 'project-b', 'sess-1.jsonl'),
      jsonl([
        user('brief'),
        user(`${'x'.repeat(700)}`),
        user('short follow-up'),
        assistant([text('Final answer')]),
      ]),
    );
    fs.writeFileSync(
      path.join(root, 'project-b', 'sess-quiet.jsonl'),
      jsonl([user('brief'), assistant([{ type: 'tool_use' }])]),
    );
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  const sessions = {
    'w-1': 'sess-1',
    'w-quiet': 'sess-quiet',
    'w-gone': 'sess-gone',
  };
  const agentGet = (name) =>
    name in sessions
      ? { result: { agent: { agent_session: { value: sessions[name] } } } }
      : { result: { agent: {} } };
  const deps = () => ({ agentGet, projectsRoot: root });

  it('finds a transcript in any project folder', () => {
    expect(findTranscript('sess-1', root)).toBe(path.join(root, 'project-b', 'sess-1.jsonl'));
  });

  it('returns null when no folder has the transcript', () => {
    expect(findTranscript('sess-gone', root)).toBeNull();
  });

  it('prints the final answer for --last', () => {
    expect(run(['--last', 'w-1'], deps())).toBe('Final answer');
  });

  it('prints each turn quoted and cut at 600 characters for --user-turns', () => {
    const output = run(['--user-turns', 'w-1'], deps());
    expect(output).toBe(`> ${'x'.repeat(600)}\n\n> short follow-up`);
  });

  it('names the agent that has no session', () => {
    expect(() => run(['--last', 'w-new'], deps())).toThrow(/w-new has no session/);
  });

  it('names the session whose transcript is missing', () => {
    expect(() => run(['--last', 'w-gone'], deps())).toThrow(/sess-gone/);
  });

  it('says so when the agent has not answered yet', () => {
    expect(() => run(['--last', 'w-quiet'], deps())).toThrow(/w-quiet has not answered/);
  });

  it('rejects an unknown option and a missing agent name', () => {
    expect(() => run(['--bogus', 'w-1'], deps())).toThrow(/--bogus/);
    expect(() => run(['--last'], deps())).toThrow(/agent name/);
  });
});
