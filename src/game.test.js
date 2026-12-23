import test from "node:test";
import assert from "node:assert/strict";
import { getValidRunStart, isNextHomeCard, moveCards, newGame, nextFoundationRank } from "./game.js";

test("deals a complete deck across eight columns and four free cells", () => {
  const game = newGame();
  assert.deepEqual(game.columns.map((column) => column.length), [7, 7, 7, 7, 6, 6, 6, 6]);
  assert.equal(new Set(game.columns.flat().map((card) => card.id)).size, 52);
  assert.equal(game.cells.length, 4);
});

test("moves a card to a valid alternating-color tableau position", () => {
  const game = newGame();
  game.columns[0] = [{ id: "red-7", suit: "♥", rank: 7 }];
  game.columns[1] = [{ id: "black-8", suit: "♣", rank: 8 }];
  const next = moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "tableau", index: 1 });
  assert.equal(next.columns[1].at(-1).id, "red-7");
  assert.equal(game.columns[0].length, 1);
});

test("rejects invalid tableau placements and out-of-order foundations", () => {
  const game = newGame();
  game.columns[0] = [{ id: "red-8", suit: "♥", rank: 8 }];
  game.columns[1] = [{ id: "red-7", suit: "♦", rank: 7 }];
  assert.equal(moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "tableau", index: 1 }), null);
  assert.equal(moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "foundation", suit: "♥" }), null);
});

test("limits moved sequences to available free-cell and empty-column capacity", () => {
  const game = newGame();
  game.columns = [
    [
      { id: "red-9", suit: "♥", rank: 9 },
      { id: "black-8", suit: "♣", rank: 8 },
      { id: "red-7", suit: "♦", rank: 7 },
    ],
    [{ id: "black-10", suit: "♠", rank: 10 }],
    [], [], [], [], [], [],
  ];
  game.cells = [null, null, null, null];
  assert.ok(moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "tableau", index: 1 }));
  game.cells = [{ id: "occupied", suit: "♣", rank: 1 }, { id: "occupied2", suit: "♠", rank: 1 }, { id: "occupied3", suit: "♦", rank: 1 }, { id: "occupied4", suit: "♥", rank: 1 }];
  game.columns = [
    game.columns[0],
    game.columns[1],
    [{ id: "block-1", suit: "♣", rank: 2 }],
    [{ id: "block-2", suit: "♠", rank: 2 }],
    [{ id: "block-3", suit: "♦", rank: 2 }],
    [{ id: "block-4", suit: "♥", rank: 2 }],
    [{ id: "block-5", suit: "♣", rank: 3 }],
    [{ id: "block-6", suit: "♠", rank: 3 }],
  ];
  assert.equal(moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "tableau", index: 1 }), null);
});

test("advances the highlighted foundation target from ace to two", () => {
  const game = newGame();
  const ace = { id: "hearts-1", suit: "♥", rank: 1 };
  const two = { id: "hearts-2", suit: "♥", rank: 2 };
  game.columns[0] = [ace];
  game.columns[1] = [two];

  assert.equal(isNextHomeCard(game, ace), true);
  assert.equal(isNextHomeCard(game, two), false);

  const next = moveCards(game, { type: "tableau", index: 0, cardIndex: 0 }, { type: "foundation", suit: "♥" });
  assert.equal(nextFoundationRank(next, "♥"), 2);
  assert.equal(isNextHomeCard(next, two), true);
});

test("finds the complete valid alternating-color run at the bottom of a column", () => {
  const column = [
    { id: "red-8", suit: "♥", rank: 8 },
    { id: "red-7", suit: "♦", rank: 7 },
    { id: "black-6", suit: "♠", rank: 6 },
    { id: "red-5", suit: "♦", rank: 5 },
  ];

  assert.equal(getValidRunStart(column), 1);
  assert.equal(getValidRunStart([]), -1);
});
