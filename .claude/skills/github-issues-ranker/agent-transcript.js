const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const USER_TURN_LIMIT = 600;
const OPTIONS = ['--last', '--user-turns'];

const parseTranscript = (text) =>
  text.split('\n').flatMap((line) => {
    if (!line.trim()) return [];
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });

const textOf = (content) =>
  typeof content === 'string'
    ? content
    : content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('\n');

const lastAnswer = (entries) => {
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    if (entry.type !== 'assistant' || entry.isSidechain) continue;
    const text = textOf(entry.message.content || []);
    if (text.trim()) return text;
  }
  return null;
};

// A message sent while the agent is working is logged as a queued_command, not as a user entry.
const typedText = (entry) => {
  if (entry.isSidechain || entry.isMeta) return null;
  if (entry.type === 'user') return textOf(entry.message.content);
  const { attachment } = entry;
  if (attachment?.type === 'queued_command' && typeof attachment.prompt === 'string') {
    return attachment.prompt;
  }
  return null;
};

const userTurns = (entries) =>
  entries
    .map(typedText)
    .filter(
      (text) =>
        text?.trim() && !text.startsWith('<') && !text.startsWith('Base directory'),
    )
    .slice(1);

const findTranscript = (sessionId, projectsRoot) => {
  for (const project of fs.readdirSync(projectsRoot)) {
    const file = path.join(projectsRoot, project, `${sessionId}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
};

const run = (args, { agentGet, projectsRoot }) => {
  const [option, agent] = args;
  if (!OPTIONS.includes(option)) {
    throw new Error(
      `Unknown option ${option ?? 'none'}. Use --last <agent> or --user-turns <agent>.`,
    );
  }
  if (!agent) throw new Error(`Missing agent name. Use ${option} <agent>.`);

  const sessionId = agentGet(agent)?.result?.agent?.agent_session?.value;
  if (!sessionId) throw new Error(`Agent ${agent} has no session yet.`);
  const file = findTranscript(sessionId, projectsRoot);
  if (!file) {
    throw new Error(`No transcript found for session ${sessionId} of agent ${agent}.`);
  }
  const entries = parseTranscript(fs.readFileSync(file, 'utf8'));

  if (option === '--user-turns') {
    return userTurns(entries)
      .map((turn) => `> ${turn.slice(0, USER_TURN_LIMIT)}`)
      .join('\n\n');
  }
  const answer = lastAnswer(entries);
  if (answer === null) throw new Error(`Agent ${agent} has not answered yet.`);
  return answer;
};

module.exports = { parseTranscript, lastAnswer, userTurns, findTranscript, run };

if (require.main === module) {
  const agentGet = (name) =>
    JSON.parse(execFileSync('herdr', ['agent', 'get', name], { encoding: 'utf8' }));
  const projectsRoot = path.join(os.homedir(), '.claude', 'projects');
  try {
    console.log(run(process.argv.slice(2), { agentGet, projectsRoot }));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
