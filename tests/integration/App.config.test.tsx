import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import type { GameConfig } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';
import { App } from '../../src/ui/App';

afterEach(() => {
  cleanup();
});

describe('App config changes and validation safety', () => {
  it('resets state and board when config changes to a smaller boardSize', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<App config={defaultGameConfig} />);

    const input = screen.getByLabelText(/dice roll/i);
    await user.type(input, '2');
    await user.click(screen.getByRole('button', { name: 'Move' }));

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('38');
    expect(container.querySelector('[data-square="38"][data-active="true"]')).toBeInTheDocument();
    expect(screen.getByText(/Turn 1:/)).toBeInTheDocument();

    const smallBoardConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 3,
      startPosition: 0,
      snakesAndLadders: [],
    };

    rerender(<App config={smallBoardConfig} />);

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
    expect(container.querySelectorAll('[data-square]')).toHaveLength(9);
    expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
    expect(screen.getByText('No moves yet.')).toBeInTheDocument();
  });

  it('shows a readable error banner for invalid config and recovers on valid config', () => {
    const invalidConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 1,
    };

    const { container, rerender } = render(<App config={invalidConfig} />);

    const banner = screen.getByTestId('config-error');
    expect(banner).toHaveAttribute('role', 'alert');
    expect(banner).toHaveTextContent(/boardSize/i);
    expect(container.querySelectorAll('[data-square]')).toHaveLength(0);

    rerender(<App config={defaultGameConfig} />);

    expect(screen.queryByTestId('config-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
    expect(container.querySelectorAll('[data-square]')).toHaveLength(100);
  });

  it('shows config error for misspelled overshootPolicy or maxChainedJumps < 2 when chained jumps enabled', () => {
    const typoPolicyConfig: GameConfig = {
      ...defaultGameConfig,
      overshootPolicy: 'bounc' as GameConfig['overshootPolicy'],
    };

    const { rerender } = render(<App config={typoPolicyConfig} />);
    const typoBanner = screen.getByTestId('config-error');
    expect(typoBanner).toHaveAttribute('role', 'alert');
    expect(typoBanner).toHaveTextContent(/overshootPolicy/i);

    const badChainConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      maxChainedJumps: 1,
    };

    rerender(<App config={badChainConfig} />);
    const chainBanner = screen.getByTestId('config-error');
    expect(chainBanner).toHaveAttribute('role', 'alert');
    expect(chainBanner).toHaveTextContent(/maxChainedJumps/i);
  });

  it('renders cleanly when startPosition lands on a jump source square and recovers on config reset', () => {
    const startOnLadderConfig: GameConfig = {
      ...defaultGameConfig,
      startPosition: 2,
    };

    const { container, rerender } = render(<App config={startOnLadderConfig} />);
    const square2 = container.querySelector('[data-square="2"]');
    expect(square2).toHaveClass('cell--ladder', 'cell--active');
    expect(square2?.querySelector('.cell-jump')).toBeInTheDocument();
    expect(square2?.querySelector('.cell-pawn')).toBeInTheDocument();

    rerender(<App config={defaultGameConfig} />);
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('0');
    expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
  });
});
