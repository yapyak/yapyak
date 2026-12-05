import type { QuickPickItem } from 'vscode';

import { commands, window } from 'vscode';

import { openDocument } from './document';
import { FIXTURE_ROOT } from './fixture-root';
import { strict as assert } from 'node:assert';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

suite('show-stat', () => {
  const progressPath = join(FIXTURE_ROOT, '.yapyak/progress.json');
  const showQuickPick = window.showQuickPick;
  let items: QuickPickItem[] = [];

  setup(async () => {
    const error = {
      fileId: 'src/a.tsx',
      locale: 'sv',
      message: 'chunk failed',
      source: 'Hello',
    };
    await mkdir(join(FIXTURE_ROOT, '.yapyak'), {
      recursive: true,
    });
    await writeFile(
      progressPath,
      JSON.stringify({
        errors: [
          error,
          {
            ...error,
            source: 'Save',
          },
          {
            ...error,
            message: 'Transient API error',
            source: 'Cancel',
          },
        ],
        finishedAt: '2026-11-21T00:00:01.000Z',
        id: 'show-stat',
        locales: [
          'sv',
        ],
        pid: 1,
        startedAt: '2026-11-21T00:00:00.000Z',
        total: 3,
        translated: 0,
      }),
    );
    Object.assign(window, {
      showQuickPick: (shown: QuickPickItem[]) => {
        items = shown;
        return Promise.resolve(shown[0]);
      },
    });
    await openDocument('src/a.tsx');
  });

  teardown(async () => {
    Object.assign(window, {
      showQuickPick,
    });
    await rm(progressPath, {
      force: true,
    });
  });

  test('groups the errors that share a locale and a message into one row', async () => {
    await commands.executeCommand('yapyak.showStats');

    assert.equal(items[0]?.label, '$(warning) sv · 2 source strings');
    assert.equal(items[0]?.description, 'chunk failed');
  });

  test('lists a lone error by its source string', async () => {
    await commands.executeCommand('yapyak.showStats');

    assert.equal(items[1]?.label, '$(warning) sv · Cancel');
    assert.equal(items[1]?.description, 'Transient API error');
  });

  test('resolves a grouped row to the locale file', async () => {
    await commands.executeCommand('yapyak.showStats');

    assert.ok(
      window.activeTextEditor?.document.uri.fsPath.endsWith(
        join('locales', 'sv.json'),
      ),
    );
  });
});
