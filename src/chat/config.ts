// Where the chat service lives and whether Fråga is offered. Capabilities from the profile only (hard rule 5).
import { profile } from '../profile';

// Dev server only: a local service can be pointed out without touching the profile, from the browser console:
// localStorage.setItem('tidslager.chat.devEndpoint', 'http://localhost:8787'). The build ignores it.
const DEV_KEY = 'tidslager.chat.devEndpoint';

function devOverride(): string {
  if (!import.meta.env.DEV) return '';
  try {
    return window.localStorage.getItem(DEV_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Base URL of server/chat without a trailing slash, or '' when none is set. */
export function chatEndpoint(): string {
  return (devOverride() || profile.chatEndpoint || '').replace(/\/+$/, '');
}

/** The profile has the chat at all (standard). */
export const chatFeature = profile.features.chat === true;

/** Fråga is offered: the feature is on and a service is configured. */
export function chatReady(): boolean {
  return chatFeature && chatEndpoint() !== '';
}
