import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLocale, setLocale } from 'yapyak';

import { useYapyak } from './use-yapyak';

afterEach(() => {
  setLocale('en');
  vi.unstubAllEnvs();
});

describe('useYapyak', () => {
  it('renders without throwing', () => {
    expect(() => renderHook(() => useYapyak()())).not.toThrow();
  });

  it('re-renders the host component when the locale changes', () => {
    let renderCount = 0;
    renderHook(() => {
      const release = useYapyak();
      try {
        renderCount += 1;
      } finally {
        release();
      }
    });
    const before = renderCount;
    act(() => {
      setLocale('sv');
    });

    expect(renderCount).toBeGreaterThan(before);
  });

  it('skips hook subscriptions for nested calls inside a render', () => {
    const Row = ({ label }: { label: string }) => {
      const release = useYapyak();
      try {
        return (
          <li key={label}>
            {label}:{getLocale()}
          </li>
        );
      } finally {
        release();
      }
    };
    const List = () => {
      const release = useYapyak();
      try {
        const [items, setItems] = useState([
          'Hello',
        ]);
        return (
          <div>
            <ul>
              {items.map((label) =>
                Row({
                  label,
                }),
              )}
            </ul>
            <button
              onClick={() =>
                setItems([
                  ...items,
                  'World',
                ])
              }
              type="button"
            >
              Save
            </button>
          </div>
        );
      } finally {
        release();
      }
    };
    const view = render(<List />);
    fireEvent.click(view.getByRole('button'));
    act(() => {
      setLocale('sv');
    });

    expect(view.getAllByRole('listitem').map((el) => el.textContent)).toEqual([
      'Hello:sv',
      'World:sv',
    ]);
  });

  it('preserves subscription after a guarded render throws', () => {
    const Broken = () => {
      const release = useYapyak();
      try {
        throw new Error('boom');
      } finally {
        release();
      }
    };
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    expect(() => render(<Broken />)).toThrow('boom');
    consoleError.mockRestore();

    let renderCount = 0;
    renderHook(() => {
      const release = useYapyak();
      try {
        renderCount += 1;
      } finally {
        release();
      }
    });
    const before = renderCount;
    act(() => {
      setLocale('sv');
    });

    expect(renderCount).toBeGreaterThan(before);
  });

  it('falls back to a noop dev subscription when `DEV` is `false`', async () => {
    vi.stubEnv('DEV', false);
    vi.resetModules();
    const { useYapyak: prodUseYapyak } = await import('./use-yapyak');
    const { setVariant } = await import('yapyak/internal');
    let renderCount = 0;
    renderHook(() => {
      const release = prodUseYapyak();
      try {
        renderCount += 1;
      } finally {
        release();
      }
    });
    const before = renderCount;
    act(() => {
      setVariant('src/a.tsx', 'Save', 'sv', 'Spara');
    });

    expect(renderCount).toBe(before);
  });
});
