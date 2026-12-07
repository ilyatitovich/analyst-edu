import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  KeyboardProvider,
  useCommand,
  useKeyboard,
  useKeyboardLayer,
  usePageScopes,
} from './KeyboardProvider';
import { MemoryRouter } from 'react-router';

const navigateMock = vi.fn();

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>(
    'react-router',
  );
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

function fireKey(
  key: string,
  opts: Partial<KeyboardEventInit> & { target?: Element } = {},
) {
  const { target, ...init } = opts;
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  (target ?? window).dispatchEvent(event);
  return event;
}

function WorkspaceHarness({
  onRun,
  modalOpen = false,
  onDismiss,
}: {
  onRun: () => void;
  modalOpen?: boolean;
  onDismiss?: () => void;
}) {
  usePageScopes(['workspace']);
  useCommand('workspace.run', onRun);
  useKeyboardLayer(modalOpen, onDismiss ?? (() => undefined));
  return <div data-testid="page">page</div>;
}

function EditableHarness({ onRun }: { onRun: () => void }) {
  usePageScopes(['workspace']);
  useCommand('workspace.run', onRun);
  useCommand('workspace.prev', onRun);
  return (
    <div>
      <input data-testid="input" />
      <button type="button" data-testid="btn">
        btn
      </button>
    </div>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter>
      <KeyboardProvider>{children}</KeyboardProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
});

describe('KeyboardProvider', () => {
  it('runs workspace.run on Mod+Enter', () => {
    const onRun = vi.fn();
    render(
      <Wrapper>
        <WorkspaceHarness onRun={onRun} />
      </Wrapper>,
    );
    act(() => {
      fireKey('Enter', { ctrlKey: true });
    });
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it('skips non-allowInEditable commands in inputs', () => {
    const onRun = vi.fn();
    render(
      <Wrapper>
        <EditableHarness onRun={onRun} />
      </Wrapper>,
    );
    const input = screen.getByTestId('input');
    act(() => {
      input.focus();
      fireKey('[', { target: input });
    });
    expect(onRun).not.toHaveBeenCalled();
  });

  it('allows Mod+Enter in inputs for workspace.run', () => {
    const onRun = vi.fn();
    render(
      <Wrapper>
        <EditableHarness onRun={onRun} />
      </Wrapper>,
    );
    const input = screen.getByTestId('input');
    act(() => {
      input.focus();
      fireKey('Enter', { ctrlKey: true, target: input });
    });
    expect(onRun).toHaveBeenCalled();
  });

  it('blocks page commands when a modal layer is open', () => {
    const onRun = vi.fn();
    const onDismiss = vi.fn();
    render(
      <Wrapper>
        <WorkspaceHarness onRun={onRun} modalOpen onDismiss={onDismiss} />
      </Wrapper>,
    );
    act(() => {
      fireKey('Enter', { ctrlKey: true });
    });
    expect(onRun).not.toHaveBeenCalled();
    act(() => {
      fireKey('Escape');
    });
    expect(onDismiss).toHaveBeenCalled();
  });

  it('unregisters handlers on unmount', () => {
    const onRun = vi.fn();
    const { unmount } = render(
      <Wrapper>
        <WorkspaceHarness onRun={onRun} />
      </Wrapper>,
    );
    unmount();
    act(() => {
      fireKey('Enter', { ctrlKey: true });
    });
    expect(onRun).not.toHaveBeenCalled();
  });

  it('matches g d sequence', () => {
    navigateMock.mockClear();
    function NavProbe() {
      const kb = useKeyboard();
      return <div>{kb.formatShortcut('nav.dashboard')}</div>;
    }
    render(
      <Wrapper>
        <NavProbe />
      </Wrapper>,
    );
    act(() => {
      fireKey('g');
      fireKey('d');
    });
    expect(navigateMock).toHaveBeenCalledWith('/');
  });

  it('runs workspace.exitEditor on Escape when no modal', () => {
    const onExit = vi.fn();
    function ExitHarness() {
      usePageScopes(['workspace']);
      useCommand('workspace.exitEditor', onExit);
      return <div data-testid="page">page</div>;
    }
    render(
      <Wrapper>
        <ExitHarness />
      </Wrapper>,
    );
    act(() => {
      fireKey('Escape');
    });
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
