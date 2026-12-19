import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameConfig } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';
import { App } from '../../src/ui/App';

afterEach(() => {
  cleanup();
});

describe('RulesDialog', () => {
  it('opens the rules dialog on "?" click, displays default rules, and closes cleanly', async () => {
    const user = userEvent.setup();
    const { container } = render(<App config={defaultGameConfig} />);

    const dialog = container.querySelector('dialog.rules-dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('open');

    await user.click(screen.getByRole('button', { name: 'Game rules' }));

    expect(dialog).toHaveAttribute('open');
    const dialogHeading = screen.getByRole('heading', { name: 'Game Rules' });
    expect(dialogHeading).toBeInTheDocument();
    expect(dialogHeading.tagName).toBe('H2');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText('Your pawn starts off the board at square 0 before your first move.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Enter a whole number from 1 to 6/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/green number climbs up/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/red number slides down/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/land on square 100 with an exact roll to win/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/stays on its current square/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog).not.toHaveAttribute('open');
  });

  it('updates rules text dynamically for bounce policy and custom board size', async () => {
    const user = userEvent.setup();
    const bounceConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 5,
      snakesAndLadders: [],
      overshootPolicy: 'bounce',
    };

    render(<App config={bounceConfig} />);
    await user.click(screen.getByRole('button', { name: 'Game rules' }));

    expect(screen.getByText(/Reach square 25 to win/i)).toBeInTheDocument();
    expect(screen.getByText(/bounces back by the extra spaces/i)).toBeInTheDocument();
  });

  it('updates rules text dynamically for clamp policy', async () => {
    const user = userEvent.setup();
    const clampConfig: GameConfig = {
      ...defaultGameConfig,
      overshootPolicy: 'clamp',
    };

    render(<App config={clampConfig} />);
    await user.click(screen.getByRole('button', { name: 'Game rules' }));

    expect(screen.getByText(/lands directly on square 100/i)).toBeInTheDocument();
  });

  it('does not render the rules button when config is invalid', () => {
    const invalidConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 1,
    };

    render(<App config={invalidConfig} />);
    expect(screen.queryByRole('button', { name: 'Game rules' })).not.toBeInTheDocument();
    expect(screen.getByTestId('config-error')).toBeInTheDocument();
  });

  it('displays non-zero startPosition and custom dice range accurately', async () => {
    const user = userEvent.setup();
    const customConfig: GameConfig = {
      ...defaultGameConfig,
      startPosition: 5,
      dice: { min: 2, max: 12 },
    };

    render(<App config={customConfig} />);
    await user.click(screen.getByRole('button', { name: 'Game rules' }));

    expect(screen.getByText('Your pawn starts on square 5.')).toBeInTheDocument();
    expect(screen.getByText(/Enter a whole number from 2 to 12/i)).toBeInTheDocument();
    expect(screen.getByText(/restart at square 5\./i)).toBeInTheDocument();
  });

  it('preserves mid-game state and input when opening, closing, and re-opening', async () => {
    const user = userEvent.setup();
    const { container } = render(<App config={defaultGameConfig} />);
    const input = screen.getByLabelText(/dice roll/i);

    await user.type(input, '2');
    await user.click(screen.getByRole('button', { name: 'Move' }));
    await user.type(input, '4');

    const dialog = container.querySelector('dialog.rules-dialog');
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Game rules' }));
    expect(dialog).toHaveAttribute('open');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog).not.toHaveAttribute('open');

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('38');
    expect(screen.getByText('Square 38 of 100')).toBeInTheDocument();
    expect(container.querySelector('[data-square="38"]')).toHaveAttribute('data-active', 'true');
    expect(screen.getByText(/Turn 1:/)).toBeInTheDocument();
    expect(input).toHaveValue('4');

    await user.click(screen.getByRole('button', { name: 'Game rules' }));
    expect(dialog).toHaveAttribute('open');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog).not.toHaveAttribute('open');
  });

  it('exposes accessibility attributes and supports outside-pointer light dismiss fallback', async () => {
    vi.stubGlobal('HTMLDialogElement', class MockDialogElement {});
    try {
      const user = userEvent.setup();
      const { container } = render(<App config={defaultGameConfig} />);
      const dialog = container.querySelector('dialog.rules-dialog') as HTMLDialogElement;

      expect(dialog).toHaveAttribute('closedby', 'any');

      await user.click(screen.getByRole('button', { name: 'Game rules' }));
      expect(dialog).toHaveAttribute('open');

      const heading = screen.getByRole('heading', { name: 'Game Rules' });
      expect(dialog).toHaveAttribute('aria-labelledby', heading.id);

      vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
        left: 100,
        right: 400,
        top: 100,
        bottom: 300,
        width: 300,
        height: 200,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      });

      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 200, clientY: 200 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 200, clientY: 200 }));
      expect(dialog).toHaveAttribute('open');

      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 10, clientY: 10 }));
      expect(dialog).not.toHaveAttribute('open');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('unmounts cleanly when config changes from valid with open dialog to invalid', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<App config={defaultGameConfig} />);

    await user.click(screen.getByRole('button', { name: 'Game rules' }));
    expect(container.querySelector('dialog.rules-dialog')).toHaveAttribute('open');

    const invalidConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 1,
    };
    rerender(<App config={invalidConfig} />);

    expect(screen.getByTestId('config-error')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Game rules' })).not.toBeInTheDocument();
    expect(container.querySelector('dialog.rules-dialog')).not.toBeInTheDocument();
  });

  it('renders custom gameRules from config including placeholders and duplicate text', async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const customRulesConfig: GameConfig = {
        ...defaultGameConfig,
        boardSize: 6,
        snakesAndLadders: [],
        gameRules: [
          'Play fair on all {{totalSquares}} squares.',
          'Duplicate rule.',
          'Duplicate rule.',
        ],
      };

      render(<App config={customRulesConfig} />);
      await user.click(screen.getByRole('button', { name: 'Game rules' }));

      expect(screen.getByText('Play fair on all 36 squares.')).toBeInTheDocument();
      expect(screen.getAllByText('Duplicate rule.')).toHaveLength(2);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('updates displayed gameRules without resetting an active game', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<App config={defaultGameConfig} />);
    const input = screen.getByLabelText(/dice roll/i);

    await user.type(input, '2');
    await user.click(screen.getByRole('button', { name: 'Move' }));
    expect(screen.getByTestId('formatted-position')).toHaveTextContent('38');

    const updatedRulesConfig: GameConfig = {
      ...defaultGameConfig,
      gameRules: ['Updated developer rule for {{totalSquares}} squares.'],
    };
    rerender(<App config={updatedRulesConfig} />);

    expect(screen.getByTestId('formatted-position')).toHaveTextContent('38');
    expect(container.querySelector('[data-square="38"]')).toHaveAttribute('data-active', 'true');
    expect(screen.getByText(/Turn 1:/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Game rules' }));
    expect(screen.getByText('Updated developer rule for 100 squares.')).toBeInTheDocument();
  });
});
