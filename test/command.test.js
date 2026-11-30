const assert = require('node:assert/strict');
const { test } = require('node:test');

const utils = require('@basedakp48/plugin-utils');
const { asCommand } = require('../src/command');

const notes = {
  name: 'release-notes',
  group: 'release',
  subcommand: 'notes',
  description: 'Show the notes of a GitHub release',
  online: true,
  args: [
    { name: 'version', description: 'Which version', type: 'string' },
    { name: 'repo', description: 'Which repository', type: 'string' },
  ],
};
const needy = {
  name: 'roll',
  description: 'Roll a die',
  online: true,
  args: [{
    name: 'sides', description: 'How many sides', type: 'integer', required: true,
  }],
};

const registry = (...commands) => new Map(commands.map(command => [command.name, command]));
const options = {
  parse: utils.parseCommand,
  usage: utils.commandUsage,
  isAllowed: utils.allowedHere,
};
const message = (text, data = {}) => ({
  uid: 'user', cid: 'discord', channel: 'channel', type: 'text', text, data: { previousText: ['.us'], ...data },
});

test('rewritten text that is a command becomes that command, keeping the rest of the message', () => {
  const msg = message('.release notes 0.66.0 | UCProjects/UnderScript', { connectorType: 'discord' });

  const { message: command } = asCommand(msg, registry(notes), options);

  assert.deepEqual(command, {
    ...msg,
    type: 'command',
    data: {
      ...msg.data,
      command: 'release-notes',
      args: { version: '0.66.0', repo: 'UCProjects/UnderScript' },
    },
  });
  assert.equal(msg.type, 'text');
});

test('text that is not a command is left as text', () => {
  assert.equal(asCommand(message('hello there'), registry(notes), options), null);
  assert.equal(asCommand(message('.nothing here'), registry(notes), options), null);
});

test('a command whose plugin is offline is not used', () => {
  const offline = { ...notes, online: false };

  assert.equal(asCommand(message('.release notes'), registry(offline), options), null);
});

test('in a private message the prefix can be left out', () => {
  const found = asCommand(message('release notes', { isPM: true }), registry(notes), options);

  assert.equal(found.message.data.command, 'release-notes');
  assert.equal(asCommand(message('release notes'), registry(notes), options), null);
});

test('a command that is not allowed in this server is left as text', () => {
  const limited = { ...notes, discord: { guilds: ['other'] } };
  const msg = message('.release notes', { connectorType: 'discord', serverID: 'here' });

  assert.equal(asCommand(msg, registry(limited), options), null);
});

test('arguments that do not fit the command give a reply with the usage', () => {
  const found = asCommand(message('.roll many'), registry(needy), options);

  assert.deepEqual(found, { reply: 'sides must be a whole number. Usage: .roll <sides>' });
});
