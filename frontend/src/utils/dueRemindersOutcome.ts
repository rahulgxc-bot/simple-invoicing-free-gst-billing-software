import type { DueRemindersResponse } from '../api/emailLogs';
import { plural } from './formatting';

export type DueRemindersOutcome = {
  heading: string;
  tone: 'success' | 'danger' | 'muted';
  /** One line per group of customers. */
  lines: string[];
  emailNotSetUp: boolean;
};

const NONE_SENT = 'No reminders sent';

function names(entries: { ledger_name: string }[]): string {
  return entries.map((entry) => entry.ledger_name).join(', ');
}

/** Ends the text with one full stop: "Sharma & Co." keeps its own. */
function sentence(text: string): string {
  return text.endsWith('.') ? text : `${text}.`;
}

/** What the box on Invoice Dues says after "Send reminders to all". */
export function dueRemindersOutcome({ sent, skipped, failed }: DueRemindersResponse): DueRemindersOutcome {
  const failedByReason = new Map<string, DueRemindersResponse['failed']>();
  for (const entry of failed) {
    failedByReason.set(entry.reason, [...(failedByReason.get(entry.reason) ?? []), entry]);
  }
  const lines = [...failedByReason].map(
    ([reason, entries]) => `Not sent to ${entries.length}: ${sentence(names(entries))} ${sentence(reason)}`,
  );

  const noEmail = skipped.filter((entry) => entry.reason_code !== 'net_payable_offset');
  if (noEmail.length > 0) {
    lines.push(sentence(`Skipped ${noEmail.length} (no email): ${names(noEmail)}`));
  }
  const offset = skipped.filter((entry) => entry.reason_code === 'net_payable_offset');
  if (offset.length > 0) {
    lines.push(sentence(`Skipped ${offset.length} (you owe them as much as they owe you): ${names(offset)}`));
  }

  if (sent.length > 0) {
    return { heading: `Reminders sent to ${plural(sent.length, 'customer')}`, tone: 'success', lines, emailNotSetUp: false };
  }
  return {
    heading: NONE_SENT,
    tone: failed.length > 0 ? 'danger' : 'muted',
    lines: lines.length > 0 ? lines : ['No reminders needed.'],
    emailNotSetUp: false,
  };
}

/** Refused before anything was sent, because there is no email account to send from. */
export function emailNotSetUpOutcome(message: string): DueRemindersOutcome {
  return { heading: NONE_SENT, tone: 'danger', lines: [message], emailNotSetUp: true };
}
