import { profile } from '../profile';

// The app's name as a wordmark: light Jost, wide spacing, a small gold rule. A label, never a link
// (Start in the tab bar is the way home).
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`.trim()}>
      <span className="wordmark-rule" aria-hidden="true" />
      {profile.appName}
    </span>
  );
}
