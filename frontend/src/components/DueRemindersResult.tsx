import { Link } from 'react-router-dom';
import type { DueRemindersOutcome } from '../utils/dueRemindersOutcome';

const HEADING_COLOR: Record<DueRemindersOutcome['tone'], string | undefined> = {
  success: 'var(--success-color)',
  danger: 'var(--text-on-danger-tint)',
  muted: undefined,
};

type DueRemindersResultProps = {
  outcome: DueRemindersOutcome;
  /** Only these users can open the email settings. */
  canManagePlatform: boolean;
};

export default function DueRemindersResult({ outcome, canManagePlatform }: DueRemindersResultProps) {
  const failed = outcome.tone === 'danger';

  return (
    <div
      className="summary-box"
      role={failed ? 'alert' : undefined}
      style={failed ? { borderColor: 'rgb(var(--rgb-danger) / 0.28)' } : undefined}
    >
      <p className="eyebrow" style={{ color: HEADING_COLOR[outcome.tone] }}>{outcome.heading}</p>
      {outcome.lines.map((line) => (
        <p key={line} className="muted-text">{line}</p>
      ))}
      {outcome.emailNotSetUp ? (
        canManagePlatform ? (
          <Link className="link-button link-button--tap" to="/settings/email">Set up email</Link>
        ) : (
          <p className="muted-text">Ask your admin to set up email.</p>
        )
      ) : null}
    </div>
  );
}
