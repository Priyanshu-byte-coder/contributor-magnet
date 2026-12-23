import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderCalendar, syncMarkdown } from '../skills/magnet-programs/scripts/calendar.mjs';

const sample = {
  updated: '2026-12-03',
  windows: [{
    id: 'sample-2026',
    name: 'Sample, Inc.; ' + 'É'.repeat(40),
    url: 'https://example.org/program',
    label: 'Project registration',
    start: '2026-12-31',
    end: '2027-01-01',
  }],
};

test('calendar: all-day dates, exclusive end, stable UID and escaped folded content', () => {
  const calendar = renderCalendar(sample);
  assert.equal(renderCalendar(sample), calendar);
  assert.ok(calendar.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!calendar.replaceAll('\r\n', '').includes('\n'));
  assert.ok(calendar.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  const unfolded = calendar.replace(/\r\n /g, '');
  assert.ok(unfolded.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.equal(unfolded.match(/BEGIN:VEVENT\r\n/g).length, 1);
  assert.equal(unfolded.match(/END:VEVENT\r\n/g).length, 1);
  assert.match(unfolded, /UID:sample-2026@contributor-magnet\r\n/);
  assert.match(unfolded, /DTSTAMP:20261203T000000Z\r\n/);
  assert.match(unfolded, /DTSTART;VALUE=DATE:20261231\r\n/);
  assert.match(unfolded, /DTEND;VALUE=DATE:20270102\r\n/);
  assert.ok(unfolded.includes('SUMMARY:Sample\\, Inc.\\; ' + 'É'.repeat(40) + ': Project registration\r\n'));
  assert.match(unfolded, /URL:https:\/\/example\.org\/program\r\n/);
});

test('calendar: invalid, reversed and duplicate windows fail rather than publish bad dates', () => {
  const entry = sample.windows[0];
  assert.throws(() => renderCalendar({ ...sample, windows: [{ ...entry, start: '2026-02-30' }] }), /Invalid calendar date/);
  assert.throws(() => renderCalendar({ ...sample, windows: [{ ...entry, end: '2026-12-30' }] }), /End precedes start/);
  assert.throws(() => renderCalendar({ ...sample, windows: [entry, entry] }), /duplicate window ID/);
});

test('calendar: a changed date updates the matching Markdown cell only', () => {
  const markdown = [
    '| Program | Organizer | Project window | Coding window |',
    '|---|---|---|---|',
    '| [Sample](https://example.org/program) | Example | Old date | Unchanged |',
    '| [Other](https://example.org/other) | Other | *(verify)* | Later |',
  ].join('\n');
  const expected = markdown.replace('Old date', 'Project registration 31 Dec 2026 – 1 Jan 2027');
  assert.equal(syncMarkdown(markdown, sample), expected);
  assert.equal(syncMarkdown(expected, sample), expected);
  assert.throws(() => syncMarkdown(markdown.replace('https://example.org/program', 'https://example.org/missing'), sample), /Missing Markdown row/);
});

test('calendar: checked-in Markdown and iCalendar match the JSON source', () => {
  const script = fileURLToPath(new URL('../skills/magnet-programs/scripts/calendar.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(readFileSync(new URL('../skills/magnet-programs/references/programs.json', import.meta.url), 'utf8'));
  const calendar = readFileSync(new URL('../skills/magnet-programs/references/programs.ics', import.meta.url), 'utf8');
  assert.equal(calendar.match(/BEGIN:VEVENT\r\n/g).length, data.windows.length);
});
