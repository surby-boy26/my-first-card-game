import React, { useEffect, useRef, useState } from "react";
import { moveCards, newGame, RED_SUITS, SUITS } from "./game.js";

const initialStatus = "Build descending sequences in alternating colors.";

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function Card({ card, selected = false, onClick, onDoubleClick, onDragStart, onDragEnd, style }) {
  return (
    <button
      type="button"
      className={`card ${RED_SUITS.has(card.suit) ? "red" : "black"}${selected ? " selected" : ""}`}
      aria-label={`${["", "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King"][card.rank]} of ${card.suit === "♦" ? "diamonds" : card.suit === "♥" ? "hearts" : card.suit === "♣" ? "clubs" : "spades"}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      style={style}
    >
      <span className="card-corner">
        <span>{card.rank === 1 ? "A" : card.rank === 11 ? "J" : card.rank === 12 ? "Q" : card.rank === 13 ? "K" : card.rank}</span>
        <span className="corner-suit">{card.suit}</span>
      </span>
      <span className="card-center" aria-hidden="true">{card.suit}</span>
      <span className="card-corner card-corner-bottom" aria-hidden="true">
        <span>{card.rank === 1 ? "A" : card.rank === 11 ? "J" : card.rank === 12 ? "Q" : card.rank === 13 ? "K" : card.rank}</span>
        <span className="corner-suit">{card.suit}</span>
      </span>
    </button>
  );
}

function EmptySlot({ label, onClick, onDrop, onDragOver, className = "" }) {
  return (
    <button
      type="button"
      className={`empty-slot ${className}`}
      aria-label={label}
      onClick={onClick}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <span>{label === "Empty foundation" ? "A" : "+"}</span>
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
    setStatus("Nice move.");
    return true;
  }

  function handleCardClick(source) {
    if (selected) {
      if (selected.type === source.type && selected.index === source.index && selected.cardIndex === source.cardIndex) {
        setSelected(null);
        return;
      }
      if (applyMove(selected, source)) return;
    }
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
    setStatus("Last move undone.");
  }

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
                    onClick={() => handleCardClick({ type: "cell", index })}
                    onDoubleClick={() => moveToFoundation({ type: "cell", index })}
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
                    <Card
                      card={pile[pile.length - 1]}
                      onClick={() => handleDestination({ type: "foundation", suit })}
                      onDragStart={(event) => event.preventDefault()}
                      onDragEnd={() => {}}
                    />
                  ) : (
                    <EmptySlot label="Empty foundation" className={`foundation-empty ${RED_SUITS.has(suit) ? "red-suit" : ""}`} onClick={() => handleDestination({ type: "foundation", suit })} onDrop={(event) => dropOn({ type: "foundation", suit }, event)} onDragOver={allowDrop} />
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
              onDrop={(event) => dropOn({ type: "tableau", index: columnIndex }, event)}
              onDragOver={allowDrop}
            >
              {column.length === 0 ? (
                <EmptySlot label={`Empty tableau column ${columnIndex + 1}`} className="tableau-empty" onClick={() => handleDestination({ type: "tableau", index: columnIndex })} onDrop={(event) => dropOn({ type: "tableau", index: columnIndex }, event)} onDragOver={allowDrop} />
              ) : (
                column.map((card, cardIndex) => {
                  const source = { type: "tableau", index: columnIndex, cardIndex };
                  const selectable = column.slice(cardIndex).every((item, index, cards) =>
                    index === 0 || (cards[index - 1].rank === item.rank + 1 && RED_SUITS.has(cards[index - 1].suit) !== RED_SUITS.has(item.suit)),
                  );
                  return (
                    <Card
                      key={card.id}
                      card={card}
                      selected={selected?.type === "tableau" && selected.index === columnIndex && selected.cardIndex === cardIndex}
                      onClick={() => selectable && handleCardClick(source)}
                      onDoubleClick={() => cardIndex === column.length - 1 && moveToFoundation(source)}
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
                })
              )}
            </div>
          ))}
        </div>

        <div className="table-footer">
          <p className="status-message"><span className="status-sparkle">✳</span>{won ? "You cleared the board — beautifully played." : status}</p>
          <div className="table-actions">
            <button className="undo-button" onClick={undo} disabled={!history.length} aria-label="Undo last move">↶ <span>Undo</span></button>
            <span className="action-divider" />
            <span className="deck-count">{52 - completedCards}<span> cards in play</span></span>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>MADE FOR A MOMENT OF CALM</span>
        <button className="how-to-play" onClick={() => setStatus("Move cards in descending order, alternating red and black. Use the four free cells as temporary storage.")}>How to play <span>↗</span></button>
      </footer>
    </main>
  );
}
