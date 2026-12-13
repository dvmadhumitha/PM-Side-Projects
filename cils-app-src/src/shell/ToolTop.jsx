/*
 * The top of a screen inside a tab (Parole's tools, Numeri): back, the title,
 * any extra button (Frasi's search), then EN. The same bar as Carte and Orale,
 * so every inner screen starts the same way.
 */
import { EnToggle } from './english.jsx';
import { IconBack } from './icons.jsx';

export default function ToolTop({ title, onBack, children }) {
  return (
    <div className="fc3-top pt-top">
      {onBack && (
        <button type="button" className="im-task-back" onClick={onBack} aria-label="Indietro">
          <IconBack />
        </button>
      )}
      <h1>{title}</h1>
      {children}
      <EnToggle />
    </div>
  );
}

// Two or three views of one list, like Prove's Esercizi / Concetti.
export function Segments({ items, value, onChange, label }) {
  return (
    <div className={`im-seg2${items.length === 2 ? ' two' : items.length === 4 ? ' four' : ''} pt-seg`} role="tablist" aria-label={label}>
      {items.map((s) => (
        <button key={s.id} type="button" role="tab" aria-selected={value === s.id} className={value === s.id ? 'on' : ''} onClick={() => onChange(s.id)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
