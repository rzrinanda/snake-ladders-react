import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import type { GameConfig } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';
import { App } from '../../src/ui/App';

afterEach(() => {
  cleanup();
});

async function submitRolls(
  user: ReturnType<typeof userEvent.setup>,
  rolls: readonly number[]
) {
  const input = screen.getByLabelText(/dice roll/i);
  const moveButton = screen.getByRole('button', { name: 'Move' });

  for (const roll of rolls) {
    await user.clear(input);
    await user.type(input, String(roll));
    await user.click(moveButton);
  }
}

function makeCustomConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    ...defaultGameConfig,
    dice: { ...defaultGameConfig.dice },
    snakesAndLadders: [],
    positionFormat: {
      rules: defaultGameConfig.positionFormat.rules.map((rule) => ({ ...rule })),
      exactOverrides: { ...defaultGameConfig.positionFormat.exactOverrides },
    },
    ...overrides,
  };
}

describe('App integration tests', () => {
  it('renders 100 squares in serpentine DOM order with 100 at top-left', () => {
    const { container } = render(<App />);
    const cells = container.querySelectorAll('[data-square]');

    expect(cells).toHaveLength(100);
    expect(cells[0]).toHaveAttribute('data-square', '100');
    expect(cells[9]).toHaveAttribute('data-square', '91');
    expect(cells[90]).toHaveAttribute('data-square', '1');
    expect(cells[99]).toHaveAttribute('data-square', '10');
  });

  it('starts at position 0 with no highlighted cell and enabled controls', () => {
    const { container } = render(<App />);

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
    expect(screen.getByText('Square 0 of 100')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
    expect(container.querySelectorAll('[aria-current="location"]')).toHaveLength(0);
    expect(screen.getByText('No moves yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();
  });

  it('updates board highlight, formatted position, input, and history on a valid move', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const input = screen.getByLabelText(/dice roll/i);

    await user.type(input, '3');
    await user.click(screen.getByRole('button', { name: 'Move' }));

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('foo');
    expect(screen.getByText('Square 3 of 100')).toBeInTheDocument();
    const square3 = container.querySelector('[data-square="3"]');
    expect(square3).toHaveAttribute('data-active', 'true');
    expect(square3).toHaveAttribute('aria-current', 'location');
    expect(input).toHaveValue('');
    expect(screen.getByText(/Turn 1: Rolled 3 from 0 to 3\./)).toBeInTheDocument();
  });

  it('concatenates multiple matching divisibility rules in the UI', async () => {
    const user = userEvent.setup();
    render(<App />);

    await submitRolls(user, [6, 6]);
    expect(screen.getByText('Square 12 of 100')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('foobaz');

    await submitRolls(user, [6, 6, 4]);
    expect(screen.getByText('Square 84 of 100')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('foobazjazz');

    await submitRolls(user, [6, 6, 4]);
    expect(screen.getByText('Square 100 of 100')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('bazbar');
  });

  it('climbs ladder 2 to 38 and highlights only the final square', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await submitRolls(user, [2]);

    expect(container.querySelector('[data-square="38"]')).toHaveAttribute('data-active', 'true');
    expect(container.querySelector('[data-square="2"]')).toHaveAttribute('data-active', 'false');
    expect(screen.getByText('Square 38 of 100')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('38');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Rolled 2 from 0 to 2. Climbed ladder to 38.'
    );
    expect(
      screen.getByText('Turn 1: Rolled 2 from 0 to 2. Climbed ladder to 38.')
    ).toBeInTheDocument();
  });

  it('slides down snake 16 to 6 and displays the final square consistently', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await submitRolls(user, [6, 6, 4]);

    expect(container.querySelector('[data-square="6"]')).toHaveAttribute('data-active', 'true');
    expect(container.querySelector('[data-square="16"]')).toHaveAttribute('data-active', 'false');
    expect(screen.getByText('Square 6 of 100')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('foo');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Rolled 4 from 12 to 16. Slid down snake to 6.'
    );
    expect(
      screen.getByText('Turn 3: Rolled 4 from 12 to 16. Slid down snake to 6.')
    ).toBeInTheDocument();
  });

  it('rejects invalid dice inputs, preserves state and input text, and clears alert on typing', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const input = screen.getByLabelText(/dice roll/i);
    const moveButton = screen.getByRole('button', { name: 'Move' });

    for (const invalidValue of ['03', '0', '7', '2.5']) {
      await user.clear(input);
      await user.type(input, invalidValue);
      await user.click(moveButton);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-describedby', 'dice-error');
      expect(input).toHaveValue(invalidValue);
      expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
      expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
      expect(screen.getByText('No moves yet.')).toBeInTheDocument();
    }

    await user.clear(input);
    await user.click(moveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveValue('');
    expect(screen.getByText('No moves yet.')).toBeInTheDocument();

    await user.type(input, '4');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('trims whitespace and submits moves on Enter key', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText(/dice roll/i);

    await user.click(input);
    await user.type(input, '  4  {Enter}');

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('baz');
    expect(screen.getByText('Square 4 of 100')).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('keeps pawn in place without winning on overshoot past 100', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await submitRolls(user, [6, 6, 6, 6, 4, 6, 6]);
    expect(screen.getByText('Square 96 of 100')).toBeInTheDocument();

    await submitRolls(user, [5]);

    expect(container.querySelector('[data-square="96"]')).toHaveAttribute('data-active', 'true');
    expect(screen.getByText('Square 96 of 100')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Move exceeds 100, staying on square 96.'
    );
    expect(screen.queryByTestId('win-banner')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move' })).toBeEnabled();
    expect(
      screen.getByText('Turn 8: Move exceeds 100, staying on square 96.')
    ).toBeInTheDocument();
  });

  it('wins on exact landing at 100, locks controls, moves focus to Reset, and ignores further moves', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await submitRolls(user, [6, 6, 6, 6, 4, 6, 6, 4]);

    const input = screen.getByLabelText(/dice roll/i);
    const moveButton = screen.getByRole('button', { name: 'Move' });
    const resetButton = screen.getByRole('button', { name: 'Reset' });

    expect(container.querySelector('[data-square="100"]')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('bazbar');
    expect(screen.getByTestId('win-banner')).toHaveTextContent(
      'You won! Reached square 100 (bazbar).'
    );
    expect(input).toBeDisabled();
    expect(moveButton).toBeDisabled();
    expect(resetButton).toBeEnabled();
    expect(resetButton).toHaveFocus();

    const historyItemsBefore = container.querySelectorAll('.history-item').length;
    await user.click(moveButton);
    expect(container.querySelectorAll('.history-item')).toHaveLength(historyItemsBefore);
    expect(screen.getByText('Square 100 of 100')).toBeInTheDocument();
  });

  it('resets state, input, errors, win banner, and focus after winning or invalid input', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const input = screen.getByLabelText(/dice roll/i);

    await user.type(input, '03');
    await user.click(screen.getByRole('button', { name: 'Move' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();

    await submitRolls(user, [6, 6, 6, 6, 4, 6, 6, 4]);
    expect(screen.getByTestId('win-banner')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
    expect(screen.getByText('Square 0 of 100')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
    expect(screen.queryByTestId('win-banner')).not.toBeInTheDocument();
    expect(screen.getByText('No moves yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move' })).toBeEnabled();
    expect(input).toBeEnabled();
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('supports varied custom configurations, state reset on rerender, and invalid config alerts', async () => {
    const user = userEvent.setup();
    const oddFiveConfig = makeCustomConfig({
      boardSize: 5,
      startPosition: 2,
      dice: { min: 1, max: 12 },
      overshootPolicy: 'bounce',
      positionFormat: {
        rules: [{ divisor: 2, label: 'even' }],
        exactOverrides: { '12': 'dozen' },
      },
      snakesAndLadders: [],
    });

    const { container, rerender } = render(<App config={oddFiveConfig} />);
    const cells = container.querySelectorAll('[data-square]');
    expect(cells).toHaveLength(25);
    expect(cells[4]).toHaveAttribute('data-square', '25');
    expect(screen.getByLabelText('Dice roll (1-12)')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('even');

    await submitRolls(user, [10]);
    expect(screen.getByText('Square 12 of 25')).toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('dozen');

    await submitRolls(user, [12]);
    expect(screen.getByText('Square 24 of 25')).toBeInTheDocument();

    await submitRolls(user, [3]);
    expect(screen.getByText('Square 23 of 25')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('bounced back to 23');

    const clampChainedConfig = makeCustomConfig({
      boardSize: 4,
      startPosition: 0,
      overshootPolicy: 'clamp',
      allowChainedJumps: true,
      snakesAndLadders: [
        [2, 6],
        [6, 12],
      ],
    });

    rerender(<App config={clampChainedConfig} />);
    expect(container.querySelectorAll('[data-square]')).toHaveLength(16);
    expect(screen.getByText('Square 0 of 16')).toBeInTheDocument();
    expect(screen.getByText('No moves yet.')).toBeInTheDocument();

    await submitRolls(user, [2]);
    expect(screen.getByText('Square 12 of 16')).toBeInTheDocument();
    expect(
      screen.getByText('Turn 1: Rolled 2 from 0 to 2. Climbed ladder to 6. Climbed ladder to 12.')
    ).toBeInTheDocument();

    await submitRolls(user, [6]);
    expect(screen.getByText('Square 16 of 16')).toBeInTheDocument();
    expect(screen.getByTestId('win-banner')).toBeInTheDocument();

    const invalidChainedConfig = makeCustomConfig({
      allowChainedJumps: false,
      snakesAndLadders: [
        [2, 10],
        [10, 30],
      ],
    });

    rerender(<App config={invalidChainedConfig} />);
    const errorBanner = screen.getByTestId('config-error');
    expect(errorBanner).toHaveAttribute('role', 'alert');
    expect(errorBanner).toHaveTextContent(/chained jump/i);
  });
});
