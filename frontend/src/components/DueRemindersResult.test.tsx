import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, test } from 'vitest';
import DueRemindersResult from './DueRemindersResult';
import { emailNotSetUpOutcome, type DueRemindersOutcome } from '../utils/dueRemindersOutcome';

function render(outcome: DueRemindersOutcome, canManagePlatform = true) {
  return renderToStaticMarkup(
    <StaticRouter location="/dues">
      <DueRemindersResult outcome={outcome} canManagePlatform={canManagePlatform} />
    </StaticRouter>,
  );
}

const outcome = (tone: DueRemindersOutcome['tone']): DueRemindersOutcome => ({
  heading: 'Heading', tone, lines: ['First line.', 'Second line.'], emailNotSetUp: false,
});

describe('DueRemindersResult', () => {
  test('puts each group on its own line, with no email link', () => {
    const html = render(outcome('success'));
    expect(html).toContain('<p class="muted-text">First line.</p><p class="muted-text">Second line.</p>');
    expect(html).toContain('var(--success-color)');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('/settings/email');
  });

  test('announces an error and never shows it in the success colour', () => {
    const html = render(outcome('danger'));
    expect(html).toContain('role="alert"');
    expect(html).toContain('var(--text-on-danger-tint)');
    expect(html).not.toContain('var(--success-color)');
  });

  test('uses no colour when nobody needed an email', () => {
    const html = render(outcome('muted'));
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('color:');
  });

  test('links to the email settings only for someone who can open them', () => {
    const notSetUp = emailNotSetUpOutcome('Email is not set up.');
    expect(render(notSetUp)).toContain('href="/settings/email"');
    expect(render(notSetUp)).not.toContain('Ask your admin');
    expect(render(notSetUp, false)).not.toContain('/settings/email');
    expect(render(notSetUp, false)).toContain('Ask your admin to set up email.');
  });
});
