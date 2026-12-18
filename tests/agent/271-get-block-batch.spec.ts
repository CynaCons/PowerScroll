/**
 * Covers: REQ-AGENT-081
 *
 * get_block with `blockIds` reads several blocks in one call, in order, lists
 * unknown ids in `missing`, and stops at the response budget, leaving the rest
 * (and any block too large to return whole) in `remaining`.
 */
import { expect, test } from '@playwright/test';
import {
  runBridge,
  runBridgeExpectingError,
  stubBridgeUrl,
  waitForBridgeReady,
  waitForCanvasReady,
} from '../helpers';
import { READ_PAGE_RESPONSE_BUDGET } from '../../src/bridge/protocol';

interface Blocks {
  blocks: Array<{ blockId: string; markdown: string }>;
  missing: string[];
  remaining: string[];
  notice?: string;
}

test.describe('271 - get_block for many blocks', () => {
  test.beforeEach(async ({ page }) => {
    await stubBridgeUrl(page);
    await page.goto('/');
    await waitForCanvasReady(page);
    await waitForBridgeReady(page);
  });

  test('reads several blocks in one call and lists unknown ids', async ({ page }) => {
    const ids: string[] = [];
    for (const markdown of ['First block', 'Second block', 'Third block']) {
      const { blockId } = await runBridge<{ blockId: string }>(page, 'append_block', { markdown });
      ids.push(blockId);
    }
    const result = await runBridge<Blocks>(page, 'get_block', { blockIds: [ids[2], 'nope', ids[0]] });
    expect(result.blocks.map((block) => block.markdown)).toEqual(['Third block', 'First block']);
    expect(result.missing).toEqual(['nope']);
    expect(result.remaining).toEqual([]);

    const bad = await runBridgeExpectingError(page, 'get_block', { blockIds: [] });
    expect(bad.code).toBe('BAD_PARAMS');
    const mixed = await runBridgeExpectingError(page, 'get_block', { blockIds: [ids[0]], blockId: ids[1] });
    expect(mixed.code).toBe('BAD_PARAMS');
  });

  test('stops at the budget and hands back the rest, never cutting a block', async ({ page }) => {
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) {
      const { blockId } = await runBridge<{ blockId: string }>(page, 'append_block', {
        markdown: `${'W'.repeat(7000)}-${i}`,
      });
      ids.push(blockId);
    }
    const { blockId: giant } = await runBridge<{ blockId: string }>(page, 'append_block', {
      markdown: 'G'.repeat(30_000),
    });

    const first = await runBridge<Blocks>(page, 'get_block', { blockIds: [giant, ...ids] });
    expect(JSON.stringify(first).length).toBeLessThanOrEqual(READ_PAGE_RESPONSE_BUDGET);
    expect(first.blocks.length).toBe(2);
    expect(first.blocks.every((block) => block.markdown.length === 7002)).toBe(true);
    expect(first.remaining).toEqual([giant, ids[2], ids[3]]);
    expect(first.notice).toMatch(/remaining/);

    const second = await runBridge<Blocks>(page, 'get_block', { blockIds: [ids[2], ids[3]] });
    expect(second.blocks.map((block) => block.blockId)).toEqual([ids[2], ids[3]]);
    expect(second.remaining).toEqual([]);
  });
});
