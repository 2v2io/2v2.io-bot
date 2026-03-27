import { readdirSync } from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import type { BotClient } from '../index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function loadCommands(client: BotClient): Promise<void> {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const files = readdirSync(commandsPath).filter(f => f.endsWith('.ts') || f.endsWith('.js'));

  for (const file of files) {
    const filePath = pathToFileURL(path.join(commandsPath, file)).href;
    const command = await import(filePath);
    if (command.data && command.execute) {
      client.commands.set(command.data.name, command);
    }
  }

  console.log(`Loaded ${client.commands.size} commands.`);
}
