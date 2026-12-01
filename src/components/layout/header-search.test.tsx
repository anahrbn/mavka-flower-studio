import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HeaderSearch } from './header-search';

// next/form needs the app router, so a plain form stands in for it.
vi.mock('next/form', () => ({
  default: (props: React.ComponentProps<'form'>) => <form {...props} />,
}));

function setup() {
  const user = userEvent.setup();
  render(<HeaderSearch maxLength={100} />);
  const button = screen.getByRole('button', { name: 'Search bouquets' });
  const input = screen.getByRole('searchbox', {
    name: 'Search bouquets',
    hidden: true,
  });
  return { user, button, input };
}

describe('HeaderSearch', () => {
  it('starts closed', () => {
    const { button } = setup();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens and moves focus to the field', async () => {
    const { user, button, input } = setup();

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveFocus();
  });

  it('closes on Escape and returns focus to the button', async () => {
    const { user, button } = setup();

    await user.click(button);
    await user.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('closes when the button is pressed again', async () => {
    const { user, button } = setup();

    await user.click(button);
    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not submit an empty search', async () => {
    const { user, button } = setup();
    const submit = vi.fn();
    document.addEventListener('submit', submit);

    await user.click(button);
    await user.keyboard('   {Enter}');

    expect(submit.mock.calls[0]?.[0].defaultPrevented).toBe(true);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    document.removeEventListener('submit', submit);
  });
});
