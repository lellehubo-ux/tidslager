import type { ReactNode } from 'react';
import { ModeIcon } from '../../components/icons';
import { modeLabel } from '../../nav/labels';

interface Props {
  id: string;
  mode: string;
  title: string;
  all?: { href: string; label: string };
  /** Extra controls in the head, e.g. the carousel's arrows on desktop. */
  tools?: ReactNode;
  className?: string;
  children: ReactNode;
}

// A shelf on the premium Home (DESIGN-V2 §3.3). The mode tag repeats the tab's icon and name, so Home teaches
// where each thing lives; it is a label, not a link, because the tab bar is the navigation.
export function Shelf({ id, mode, title, all, tools, className = '', children }: Props) {
  return (
    <section className={`shelf ${className}`.trim()} aria-labelledby={`shelf-${id}`}>
      <header className="shelf-head">
        <span className="shelf-mode"><ModeIcon mode={mode} /> {modeLabel(mode)}</span>
        <h2 id={`shelf-${id}`}>{title}</h2>
        {tools}
        {all && <a className="shelf-all" href={all.href}>{all.label} ›</a>}
      </header>
      {children}
    </section>
  );
}
