import { describe, expect, test } from 'vitest';
import type { DueRemindersResponse } from '../api/emailLogs';
import { dueRemindersOutcome, emailNotSetUpOutcome } from './dueRemindersOutcome';

const LIMIT = 'Daily email limit reached (50 per 24 hours). Please try again later.';
const SMTP = 'Could not send the email. Check the SMTP settings.';

let nextId = 1;
const party = (ledger_name: string) => ({ ledger_id: nextId++, ledger_name, email: 'a@example.com' });
const failed = (name: string, reason: string) => ({ ...party(name), reason });
const skipped = (name: string, reason_code: 'no_email' | 'net_payable_offset') => ({
  ledger_id: nextId++, ledger_name: name, reason: 'x', reason_code,
});
const response = (parts: Partial<DueRemindersResponse>): DueRemindersResponse => ({
  message: 'Due reminders sent to 0 ledgers', sent: [], skipped: [], failed: [], ...parts,
});

describe('dueRemindersOutcome', () => {
  test('says how many customers got a reminder', () => {
    expect(dueRemindersOutcome(response({ sent: [party('Ravi Stores')] }))).toEqual({
      heading: 'Reminders sent to 1 customer', tone: 'success', lines: [], emailNotSetUp: false,
    });
    expect(dueRemindersOutcome(response({ sent: [party('A'), party('B')] })).heading).toBe('Reminders sent to 2 customers');
  });

  test('gives one line per reason, then the skipped customers', () => {
    const outcome = dueRemindersOutcome(response({
      sent: [party('Ravi Stores')],
      failed: [failed('Sai Provision', LIMIT), failed('Meena Kirana', SMTP), failed('गुप्ता ट्रेडर्स', LIMIT)],
      skipped: [skipped('Both Ways', 'net_payable_offset'), skipped('No Mail', 'no_email')],
    }));

    expect(outcome.tone).toBe('success');
    expect(outcome.lines).toEqual([
      `Not sent to 2: Sai Provision, गुप्ता ट्रेडर्स. ${LIMIT}`,
      `Not sent to 1: Meena Kirana. ${SMTP}`,
      'Skipped 1 (no email): No Mail.',
      'Skipped 1 (you owe them as much as they owe you): Both Ways.',
    ]);
  });

  test('is an error when every send failed', () => {
    const outcome = dueRemindersOutcome(response({ failed: [failed('Ravi Stores', SMTP)] }));
    expect(outcome).toMatchObject({ heading: 'No reminders sent', tone: 'danger' });
  });

  test('is neither a success nor an error when nobody could be sent one', () => {
    expect(dueRemindersOutcome(response({ skipped: [skipped('No Mail', 'no_email')] })))
      .toMatchObject({ heading: 'No reminders sent', tone: 'muted' });
    expect(dueRemindersOutcome(response({})))
      .toMatchObject({ heading: 'No reminders sent', tone: 'muted', lines: ['No reminders needed.'] });
  });

  test('does not double the full stop after a name like "Sharma & Co."', () => {
    const { lines } = dueRemindersOutcome(response({
      failed: [failed('Sharma & Co.', 'No connection')], skipped: [skipped('Gupta & Co.', 'no_email')],
    }));
    expect(lines).toEqual(['Not sent to 1: Sharma & Co. No connection.', 'Skipped 1 (no email): Gupta & Co.']);
  });
});

test('emailNotSetUpOutcome shows the message from the server as an error', () => {
  expect(emailNotSetUpOutcome('Set it up.')).toEqual({
    heading: 'No reminders sent', tone: 'danger', lines: ['Set it up.'], emailNotSetUp: true,
  });
});
