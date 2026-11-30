function asCommand(msg, commands, {
  parse, usage, isAllowed = () => true, prefix = '.',
}) {
  const online = Array.from(commands.values()).filter(command => command.online);
  const direct = Boolean(msg.data && msg.data.isPM === true);
  const parsed = parse(msg.text, online, { prefix, direct });
  if (!parsed || !isAllowed(parsed.command, msg)) return null;

  if (parsed.problem) {
    return { reply: `${parsed.problem}. Usage: ${usage(parsed.command, prefix)}` };
  }
  return {
    message: {
      ...msg,
      type: 'command',
      data: {
        ...msg.data,
        command: parsed.command.name,
        args: parsed.args,
      },
    },
  };
}

module.exports = { asCommand };
