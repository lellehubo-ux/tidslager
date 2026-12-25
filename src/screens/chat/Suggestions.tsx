// Suggested questions as chips: one tap asks the question. Text on every chip, no hidden gestures.
export function Suggestions({ heading, items, onPick, disabled }: {
  heading: string;
  items: string[];
  onPick: (question: string) => void;
  disabled?: boolean;
}) {
  return (
    <section className="chat-suggestions" aria-label={heading}>
      <h2 className="chat-suggestions-heading">{heading}</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <button type="button" className="chat-chip" disabled={disabled} onClick={() => onPick(item)}>{item}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
