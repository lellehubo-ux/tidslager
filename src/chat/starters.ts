// Starter questions shown before the first question: about the item in view, or general plus one for the mode
// the chat was opened from. Static strings from sv.json, so they cost nothing.
import { t, tOr } from '../i18n/t';
import type { ItemContext } from './chatApi';

export function starterQuestions(context: ItemContext | undefined, returnTo: string): string[] {
  if (context) {
    return [t('chat.suggest.item.1', { title: context.title }), t('chat.suggest.item.2'), t('chat.suggest.item.3')];
  }
  const mode = returnTo.replace(/^\/+/, '').split('/')[0] ?? '';
  const forMode = mode ? tOr(`chat.suggest.${mode}`, '') : '';
  const general = [t('chat.suggest.start.1'), t('chat.suggest.start.2'), t('chat.suggest.start.3')];
  return forMode ? [forMode, ...general.slice(0, 2)] : general;
}
