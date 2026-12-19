import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { defaultGameConfig } from '../src/engine/config';
import type { GameConfig } from '../src/engine/types';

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
});
