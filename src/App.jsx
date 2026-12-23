import React, { useEffect, useRef, useState } from "react";
import { getValidRunStart, isNextHomeCard, moveCards, newGame, nextFoundationRank, RED_SUITS, SUITS } from "./game.js";

const initialStatus = "Gold outlines mark the next card each foundation needs.";
const RANK_LABELS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUIT_NAMES = { "♣": "clubs", "♦": "diamonds", "♥": "hearts", "♠": "spades" };

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function rankLabel(rank) {
  return RANK_LABELS[rank] ?? "";
}

function Card({
  card,
  selected = false,
  featured = false,
  buried = false,
  homeTarget = false,
  centerSuit = false,
  onClick,
  onDragStart,
  onDragEnd,
  style,
}) {
  const accessibilityLabel = `${["", "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King"][card.rank]} of ${SUIT_NAMES[card.suit]}${buried ? ", covered" : ""}${homeTarget ? ", next card needed for its foundation" : ""}`;

  return (
    <button
      type="button"
      className={`card ${RED_SUITS.has(card.suit) ? "red" : "black"}${selected ? " selected" : ""}${featured ? " featured" : ""}${buried ? " buried" : ""}${homeTarget ? " home-target" : ""}`}
      aria-label={accessibilityLabel}
      onClick={onClick}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      style={style}
    >
      <span className="card-corner-top">
        <span className="corner-suit">{card.suit}</span>
        <span className="corner-rank">{rankLabel(card.rank)}</span>
      </span>
      {centerSuit && <span className="foundation-ace-suit" aria-hidden="true">{card.suit}</span>}
      {featured && <span className="featured-rank" aria-hidden="true">{rankLabel(card.rank)}</span>}
    </button>
  );
}

function EmptySlot({ label, marker = "+", onClick, onDrop, onDragOver, className = "" }) {
  return (
    <button
      type="button"
      className={`empty-slot ${className}`}
      aria-label={label}
      onClick={onClick}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <span>{marker}</span>
    </button>
  );
}

export default function App() {
  const [game, setGame] = useState(newGame);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState(initialStatus);
  const [dragging, setDragging] = useState(false);
  const dragSource = useRef(null);
  const lastCardTap = useRef(null);
  const won = SUITS.every((suit) => game.foundations[suit].length === 13);

  useEffect(() => {
    if (won) {
      setStatus("Beautifully played. You cleared the board!");
    }
  }, [won]);

  useEffect(() => {
    if (won) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [won]);

  function startNewGame() {
    setGame(newGame());
    setSelected(null);
    lastCardTap.current = null;
    setHistory([]);
    setMoves(0);
    setSeconds(0);
    setStatus("New deal. Make yourself at home.");
  }

  function applyMove(source, destination) {
    const next = moveCards(game, source, destination);
    if (!next) {
      setSelected(null);
      setStatus("That card can't go there. Try another move.");
      return false;
    }
    setHistory((previous) => [...previous, { game, moves }]);
    setGame(next);
    setMoves((value) => value + 1);
    setSelected(null);
    lastCardTap.current = null;
    setStatus("Nice move.");
    return true;
  }

  function handleCardClick(source) {
    if (selected) {
      const isSameCard =
        selected.type === source.type &&
        selected.index === source.index &&
        selected.cardIndex === source.cardIndex;
      if (isSameCard) {
        const key = `${source.type}:${source.index}:${source.cardIndex ?? ""}`;
        const now = Date.now();
        if (lastCardTap.current?.key === key && now - lastCardTap.current.time <= 450) {
          lastCardTap.current = null;
          moveToFoundation(source);
          return;
        }
        lastCardTap.current = null;
        setSelected(null);
        return;
      }
      if (applyMove(selected, source)) return;
    }
    lastCardTap.current = {
      key: `${source.type}:${source.index}:${source.cardIndex ?? ""}`,
      time: Date.now(),
    };
    setSelected(source);
    setStatus("Now choose an open cell, foundation, or a valid tableau column.");
  }

  function handleDestination(destination) {
    if (!selected) return;
    applyMove(selected, destination);
  }

  function moveToFoundation(source) {
    const card = source.type === "cell"
      ? game.cells[source.index]
      : game.columns[source.index][source.cardIndex];
    if (!card) return;
    applyMove(source, { type: "foundation", suit: card.suit });
  }

  function undo() {
    const previous = history[history.length - 1];
    if (!previous) return;
    setGame(previous.game);
    setMoves(previous.moves);
    setHistory((value) => value.slice(0, -1));
    setSelected(null);
    lastCardTap.current = null;
    setStatus("Last move undone.");
  }

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (event.key === "Escape") {
        setSelected(null);
        lastCardTap.current = null;
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
      } else if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === "n"
      ) {
        startNewGame();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [game, history, moves]);

  function allowDrop(event) {
    event.preventDefault();
  }

  function dropOn(destination, event) {
    event.preventDefault();
    event.stopPropagation();
    const source = dragSource.current;
    if (source) applyMove(source, destination);
    setDragging(false);
    dragSource.current = null;
  }

  const completedCards = SUITS.reduce((total, suit) => total + game.foundations[suit].length, 0);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="The Card Table home">
          <span className="brand-mark">♠</span>
          <span className="brand-name">THE CARD TABLE<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-note"><span className="online-dot" /> A little space to think</div>
        <button className="new-game-button" onClick={startNewGame}>
          <span className="new-game-icon">↻</span> New game
        </button>
      </header>

      <section className="game-heading">
        <div>
          <p className="eyebrow">THE CLASSIC, REIMAGINED</p>
          <h1>Free<span>Cell</span></h1>
          <p className="subtitle">A little strategy goes a long way.</p>
        </div>
        <div className="game-stats" aria-label="Game statistics">
          <div className="stat"><span className="stat-label">TIME</span><strong>{formatTime(seconds)}</strong></div>
          <span className="stat-divider" />
          <div className="stat"><span className="stat-label">MOVES</span><strong>{moves.toString().padStart(2, "0")}</strong></div>
          <span className="stat-divider" />
          <div className="stat"><span className="stat-label">CARDS HOME</span><strong>{completedCards}<span className="stat-total"> / 52</span></strong></div>
        </div>
      </section>

      <section className={`table ${dragging ? "is-dragging" : ""}`} aria-label="FreeCell game board">
        <div className="top-row">
          <div className="slot-group" aria-label="Free cells">
            {game.cells.map((card, index) => (
              <div
                className="slot-wrap"
                key={`cell-${index}`}
                onDrop={(event) => dropOn({ type: "cell", index }, event)}
                onDragOver={allowDrop}
              >
                {card ? (
                  <Card
                    card={card}
                    selected={selected?.type === "cell" && selected.index === index}
                    featured
                    homeTarget={isNextHomeCard(game, card)}
                    onClick={() => handleCardClick({ type: "cell", index })}
                    onDragStart={(event) => {
                      dragSource.current = { type: "cell", index };
                      setDragging(true);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setDragging(false)}
                  />
                ) : (
                  <EmptySlot label={`Free cell ${index + 1}`} onClick={() => handleDestination({ type: "cell", index })} onDrop={(event) => dropOn({ type: "cell", index }, event)} onDragOver={allowDrop} />
                )}
              </div>
            ))}
          </div>
          <div className="slot-group foundations" aria-label="Foundations">
            {SUITS.map((suit) => {
              const pile = game.foundations[suit];
              return (
                <div
                  className="slot-wrap"
                  key={suit}
                  onDrop={(event) => dropOn({ type: "foundation", suit }, event)}
                  onDragOver={allowDrop}
                >
                  {pile.length ? (
                    <>
                      <Card
                        card={pile[pile.length - 1]}
                        centerSuit={pile[pile.length - 1].rank === 1}
                        onClick={() => handleDestination({ type: "foundation", suit })}
                        onDragStart={(event) => event.preventDefault()}
                        onDragEnd={() => {}}
                      />
                      <span className="foundation-next" aria-label={nextFoundationRank(game, suit) ? `Next home: ${rankLabel(nextFoundationRank(game, suit))}` : "Foundation complete"}>
                        {rankLabel(nextFoundationRank(game, suit)) || "✓"}
                      </span>
                    </>
                  ) : (
                    <EmptySlot label={`Foundation ${SUIT_NAMES[suit]}, needs ${rankLabel(nextFoundationRank(game, suit))}`} marker={rankLabel(nextFoundationRank(game, suit))} className={`foundation-empty ${RED_SUITS.has(suit) ? "red-suit" : ""}`} onClick={() => handleDestination({ type: "foundation", suit })} onDrop={(event) => dropOn({ type: "foundation", suit }, event)} onDragOver={allowDrop} />
                  )}
                  {!pile.length && <span className={`foundation-suit ${RED_SUITS.has(suit) ? "red-suit" : ""}`}>{suit}</span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="tableau" aria-label="Tableau columns">
          {game.columns.map((column, columnIndex) => (
            <div
              className="tableau-column"
              key={`column-${columnIndex}`}
              style={{ "--column-stack-height": `${Math.max(0, column.length - 1) * 32}px` }}
              onDrop={(event) => dropOn({ type: "tableau", index: columnIndex }, event)}
              onDragOver={allowDrop}
            >
              {column.length === 0 ? (
                <EmptySlot label={`Empty tableau column ${columnIndex + 1}`} className="tableau-empty" onClick={() => handleDestination({ type: "tableau", index: columnIndex })} onDrop={(event) => dropOn({ type: "tableau", index: columnIndex }, event)} onDragOver={allowDrop} />
              ) : (
                (() => {
                  const runStart = getValidRunStart(column);
                  return column.map((card, cardIndex) => {
                    const source = { type: "tableau", index: columnIndex, cardIndex };
                    const selectable = cardIndex >= runStart;
                    return (
                      <Card
                        key={card.id}
                        card={card}
                        selected={selected?.type === "tableau" && selected.index === columnIndex && selected.cardIndex === cardIndex}
                        featured={selectable}
                        buried={!selectable}
                        homeTarget={isNextHomeCard(game, card)}
                        onClick={() => selectable && handleCardClick(source)}
                        onDragStart={(event) => {
                          if (!selectable) {
                            event.preventDefault();
                            return;
                          }
                          dragSource.current = source;
                          setDragging(true);
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", card.id);
                        }}
                        onDragEnd={() => {
                          setDragging(false);
                          dragSource.current = null;
                        }}
                        style={{ top: `${cardIndex * 32}px`, zIndex: cardIndex + 1 }}
                      />
                    );
                  });
                })()
              )}
            </div>
          ))}
        </div>

        <div className="table-footer">
          <p className="status-message"><span className="status-sparkle">✳</span>{won ? "You cleared the board — beautifully played." : status}</p>
          <div className="table-actions">
            <button className="undo-button" onClick={undo} disabled={!history.length} aria-label="Undo last move (Command or Control + Z)">↶ <span>Undo</span></button>
            <span className="action-divider" />
            <span className="deck-count">{52 - completedCards}<span> cards in play</span></span>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>MADE FOR A MOMENT OF CALM</span>
        <button className="how-to-play" onClick={() => setStatus("Move cards down in alternating colors. Double-tap to send a card home. Gold outlines show the next card needed by each foundation, even when covered. Esc clears selection; ⌘/Ctrl+Z undoes; N starts a new game.")}>How to play <span>↗</span></button>
      </footer>
    </main>
  );
}
