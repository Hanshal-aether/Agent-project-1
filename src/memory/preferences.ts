import { tool } from 'ai';
import { z } from 'zod';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const PREFS_PATH = new URL('./preferences.md', import.meta.url).pathname;

function readRaw(): string {
  if (!existsSync(PREFS_PATH)) return '';
  return readFileSync(PREFS_PATH, 'utf8');
}

export const listPreferences = tool({
  description: 'Read all saved user preferences. Always call this first, at the start of every research or outreach run.',
  inputSchema: z.object({}),
  execute: async () => readRaw(),
});

export const addPreference = tool({
  description:
    'Save a new user preference as a bullet point. Only call this when the user explicitly states a preference (e.g. "for shipping companies, lead with multilingual support"). Never invent one.',
  inputSchema: z.object({ text: z.string().describe('The preference text to save, in plain English.') }),
  execute: async ({ text }) => {
    let content = readRaw();
    if (!content) content = '# Preferences\n';
    if (content.includes(text.trim())) {
      return `Already saved: ${text}`;
    }
    content = content.trimEnd() + `\n- ${text.trim()}\n`;
    writeFileSync(PREFS_PATH, content, 'utf8');
    return `Saved preference: ${text}`;
  },
});

export const removePreference = tool({
  description: 'Remove a saved preference. Match is case-insensitive substring; only call when the user explicitly asks to forget/remove a preference.',
  inputSchema: z.object({ text: z.string().describe('Text (or a distinctive fragment) of the preference to remove.') }),
  execute: async ({ text }) => {
    const content = readRaw();
    if (!content) return 'No preferences saved.';
    const lines = content.split('\n');
    const needle = text.trim().toLowerCase();
    let removed = false;
    const kept = lines.filter((line) => {
      if (!removed && line.trim().startsWith('-') && line.toLowerCase().includes(needle)) {
        removed = true;
        return false;
      }
      return true;
    });
    if (!removed) return `No matching preference found for: ${text}`;
    writeFileSync(PREFS_PATH, kept.join('\n'), 'utf8');
    return `Removed preference matching: ${text}`;
  },
});
