import { useEffect, useRef } from 'react';
import type { CommandChoice, useSpaceBlockCommands } from './spaceBlockCommands';

export function SpaceBlockCommandMenu({
  menu: { match, listId, choices, selectedIndex, message },
  onChoose,
}: {
  menu: ReturnType<typeof useSpaceBlockCommands>;
  onChoose: (choice: CommandChoice) => void;
}) {
  const selected = useRef<HTMLButtonElement>(null);
  const selectedId = choices[selectedIndex]?.id;
  const heading =
    match?.kind === 'slash'
      ? '블록 유형'
      : match?.kind === 'card'
        ? 'SPEC 카드 삽입'
        : 'SPEC 링크 삽입';

  useEffect(() => {
    const option = selected.current;
    const list = option?.parentElement;
    if (!option || !list) return;
    const bounds = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
  }, [selectedId]);

  return (
    <div className="space-block-commands">
      <strong className="space-block-command-heading">{heading}</strong>
      <div className="space-block-command-list" id={listId} role="listbox" aria-label={heading}>
        {choices.map((choice, index) => (
          <button
            key={choice.id}
            ref={index === selectedIndex ? selected : undefined}
            id={`${listId}-${index}`}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChoose(choice)}
          >
            <span>{choice.label}</span>
            {choice.kind === 'spec' && (
              <small className="muted">
                {choice.spec.specId} · {choice.spec.documentTitle}
              </small>
            )}
          </button>
        ))}
      </div>
      {!choices.length && (
        <p className="muted small" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
