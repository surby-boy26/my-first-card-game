export const SUITS = ["♣", "♦", "♥", "♠"];
export const RED_SUITS = new Set(["♦", "♥"]);

export function createDeck() {
  return SUITS.flatMap((suit) =>
    Array.from({ length: 13 }, (_, index) => ({
      id: `${suit}-${index + 1}`,
      suit,
      rank: index + 1,
    })),
  );
}

export function shuffle(cards) {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function newGame() {
  const columns = Array.from({ length: 8 }, () => []);
  shuffle(createDeck()).forEach((card, index) => {
    columns[index % 8].push(card);
  });

  return {
    columns,
    cells: Array(4).fill(null),
    foundations: Object.fromEntries(SUITS.map((suit) => [suit, []])),
  };
}

export function isValidSequence(cards) {
  return cards.every((card, index) => {
    if (index === 0) return true;
    const previous = cards[index - 1];
    return (
      previous.rank === card.rank + 1 &&
      RED_SUITS.has(previous.suit) !== RED_SUITS.has(card.suit)
    );
  });
}

export function getValidRunStart(column) {
  let start = column.length - 1;
  while (start > 0) {
    const previous = column[start - 1];
    const current = column[start];
    const alternatesColor = RED_SUITS.has(previous.suit) !== RED_SUITS.has(current.suit);
    if (previous.rank !== current.rank + 1 || !alternatesColor) break;
    start -= 1;
  }
  return start;
}

export function nextFoundationRank(state, suit) {
  const cards = state.foundations[suit].length;
  return cards < 13 ? cards + 1 : null;
}

export function isNextHomeCard(state, card) {
  return nextFoundationRank(state, card.suit) === card.rank;
}

function cardsFrom(state, source) {
  if (source.type === "cell") {
    const card = state.cells[source.index];
    return card ? [card] : [];
  }
  if (source.type === "tableau") {
    return state.columns[source.index].slice(source.cardIndex);
  }
  return [];
}

function canBuildOn(card, column) {
  if (!column.length) return true;
  const top = column[column.length - 1];
  return (
    top.rank === card.rank + 1 &&
    RED_SUITS.has(top.suit) !== RED_SUITS.has(card.suit)
  );
}

export function moveCards(state, source, destination) {
  const moving = cardsFrom(state, source);
  if (!moving.length) return null;

  if (source.type === "tableau" && !isValidSequence(moving)) return null;
  if (source.type === "cell" && moving.length !== 1) return null;

  if (destination.type === "tableau") {
    if (source.type === "tableau" && source.index === destination.index) return null;
    const emptyCells = state.cells.filter((card) => card === null).length;
    const emptyColumns = state.columns.filter(
      (column, index) => column.length === 0 && !(source.type === "tableau" && index === source.index),
    ).length;
    const capacity = (emptyCells + 1) * 2 ** emptyColumns;
    if (moving.length > capacity) return null;
    if (!canBuildOn(moving[0], state.columns[destination.index])) return null;
  } else if (destination.type === "cell") {
    if (moving.length !== 1 || state.cells[destination.index] !== null) return null;
  } else if (destination.type === "foundation") {
    if (moving.length !== 1) return null;
    const pile = state.foundations[destination.suit];
    if (moving[0].suit !== destination.suit) return null;
    if (moving[0].rank !== (pile.length ? pile[pile.length - 1].rank + 1 : 1)) return null;
  } else {
    return null;
  }

  const next = {
    columns: state.columns.map((column) => [...column]),
    cells: [...state.cells],
    foundations: Object.fromEntries(
      SUITS.map((suit) => [suit, [...state.foundations[suit]]]),
    ),
  };

  if (source.type === "tableau") {
    next.columns[source.index].splice(source.cardIndex);
  } else {
    next.cells[source.index] = null;
  }

  if (destination.type === "tableau") {
    next.columns[destination.index].push(...moving);
  } else if (destination.type === "cell") {
    next.cells[destination.index] = moving[0];
  } else {
    next.foundations[destination.suit].push(moving[0]);
  }

  return next;
}
