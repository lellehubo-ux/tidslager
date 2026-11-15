import { profile } from './profile';
import sv from './i18n/sv.json';

// Empty start screen for step 0. Dagens tidsresa and navigation arrive in step 2.
export function App() {
  return (
    <main className="home">
      <h1>{profile.appName}</h1>
      <p>{sv['home.placeholder']}</p>
    </main>
  );
}
