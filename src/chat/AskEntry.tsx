import type { MouseEvent } from 'react';
import { t } from '../i18n/t';
import type { ListItem } from '../types';
import { chatReady } from './config';
import { CHAT_PATH, openChat } from './session';

// Entry points to Fråga. Shown only when the profile has the chat and a service is configured (hard rule 5).

const IconAsk = () => (
  <svg className="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    <path d="M9.8 9.2a2.2 2.2 0 1 1 3.1 2c-.6.3-.9.7-.9 1.3M12 14.2h.01" />
  </svg>
);

/** Floating "Fråga" above the tab bar, on Home and mode screens. */
export function AskFab() {
  if (!chatReady()) return null;
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    openChat();
  };
  return (
    <a className="ask-fab" href={`#${CHAT_PATH}`} onClick={onClick}>
      <IconAsk /> <span>{t('chat.fab')}</span>
    </a>
  );
}

/** "Fråga om den här" on a map or picture: passes only the public id, title and time, never private data. */
export function AskAction({ item }: { item: Pick<ListItem, 'id' | 'title' | 'year'> }) {
  if (!chatReady()) return null;
  return (
    <button type="button" className="action-button is-tertiary ask-action"
      onClick={() => openChat({ id: item.id, title: item.title, tid: item.year.label })}>
      <IconAsk /> {t('chat.askAbout')}
    </button>
  );
}
