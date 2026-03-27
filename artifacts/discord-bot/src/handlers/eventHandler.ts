import { readdirSync } from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import type { BotClient } from '../index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function loadEvents(client: BotClient): Promise<void> {
  const eventsPath = path.join(__dirname, '..', 'events');
  const files = readdirSync(eventsPath).filter(f => f.endsWith('.ts') || f.endsWith('.js'));

  for (const file of files) {
    const filePath = pathToFileURL(path.join(eventsPath, file)).href;
    const event = await import(filePath);
    if (event.once) {
      client.once(event.name, (...args: unknown[]) => event.execute(client, ...args));
    } else {
      client.on(event.name, (...args: unknown[]) => event.execute(client, ...args));
    }
  }

  console.log(`Loaded ${files.length} events.`);
}
