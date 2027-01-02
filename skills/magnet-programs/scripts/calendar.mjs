#!/usr/bin/env node
// Generate the registration-window cells and an all-day calendar from the same dates.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function date(value) {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(+parsed) ||
      parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid calendar date: ${value}`);
  }
  return parsed;
}

function validate({ updated, windows }) {
  date(updated);
  const ids = new Set();
  for (const window of windows) {
    const { id, name, url, label, start, end } = window;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || ids.has(id)) {
      throw new Error(`Invalid or duplicate window ID: ${id}`);
    }
    ids.add(id);
    if (!name || !label || !/^https?:\/\/[^\s|]+$/.test(url)) {
      throw new Error(`Missing name, label or valid source URL: ${id}`);
    }
    if (date(end) < date(start)) throw new Error(`End precedes start: ${id}`);
  }
}

const compact = (value) => value.replaceAll('-', '');
const escapeText = (value) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n')
  .replace(/;/g, '\\;').replace(/,/g, '\\,');

// RFC 5545 content lines fold at 75 octets, including the continuation space.
function fold(line) {
  const parts = [];
  let part = '';
  for (const char of line) {
    if (Buffer.byteLength(part + char) > 75) {
      parts.push(part);
      part = ' ';
    }
    part += char;
  }
  parts.push(part);
  return parts.join('\r\n');
}

export function renderCalendar(data) {
  validate(data);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Contributor Magnet//Program Windows//EN',
    'CALSCALE:GREGORIAN'];
  for (const { id, name, url, label, start, end } of data.windows) {
    const exclusiveEnd = date(end);
    exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${id}@contributor-magnet`,
      `DTSTAMP:${compact(data.updated)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(exclusiveEnd.toISOString().slice(0, 10))}`,
      `SUMMARY:${escapeText(`${name}: ${label}`)}`,
      `DESCRIPTION:${escapeText('Check the official program page before acting: ' + url)}`,
      `URL:${url}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

function formatWindow({ label, start, end, note }) {
  const format = (value, year) => new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}),
  }).format(date(value));
  const from = format(start, start.slice(0, 4) !== end.slice(0, 4));
  const range = start === end ? format(end, true) : `${from} – ${format(end, true)}`;
  return `${label} ${range}${note ? '; ' + note : ''}`;
}

// Update only date cells in the existing tables, keeping all other columns intact.
export function syncMarkdown(markdown, data) {
  validate(data);
  const seen = new Set();
  let windowColumn = -1;
  const result = markdown.split('\n').map((line) => {
    if (!line.startsWith('|')) {
      windowColumn = -1;
      return line;
    }
    const cells = line.split('|');
    if (cells[1]?.trim() === 'Program') {
      windowColumn = cells.findIndex((cell) => ['Project window', 'Window'].includes(cell.trim()));
      return line;
    }
    if (windowColumn < 0) return line;
    const url = cells[1]?.match(/\]\((https?:\/\/[^)]+)\)/)?.[1];
    const windows = data.windows.filter((window) => window.url === url);
    if (!windows.length) return line;
    for (const window of windows) {
      if (seen.has(window.id)) throw new Error(`Duplicate Markdown row for ${window.id}`);
      seen.add(window.id);
    }
    cells[windowColumn] = ' ' + windows.map(formatWindow).join('; ') + ' ';
    return cells.join('|');
  }).join('\n');
  for (const window of data.windows) {
    if (!seen.has(window.id)) throw new Error(`Missing Markdown row for ${window.id}`);
  }
  return result;
}

function main(args) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node calendar.mjs [--check]\nRegenerate references/programs.md date cells and programs.ics; --check detects stale output.');
    return;
  }
  if (args.some((arg) => arg !== '--check')) throw new Error('Unknown argument (see --help)');
  const data = JSON.parse(readFileSync(new URL('../references/programs.json', import.meta.url), 'utf8'));
  const markdownPath = new URL('../references/programs.md', import.meta.url);
  const calendarPath = new URL('../references/programs.ics', import.meta.url);
  const markdown = readFileSync(markdownPath, 'utf8');
  const next = syncMarkdown(markdown, data);
  const calendar = renderCalendar(data);
  if (args.includes('--check')) {
    if (markdown !== next || readFileSync(calendarPath, 'utf8') !== calendar) {
      throw new Error('Program dates are out of sync; run calendar.mjs to regenerate them');
    }
  } else {
    writeFileSync(markdownPath, next);
    writeFileSync(calendarPath, calendar);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)); }
  catch (error) {
    console.error(error.message);
    process.exitCode = error.message.startsWith('Unknown argument') ? 2 : 1;
  }
}
