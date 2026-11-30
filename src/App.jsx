import { AppProvider } from './context/AppProvider.jsx';
import { AppShell } from './components/AppShell.jsx';

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
