// Root component: providers wrap the whole app.
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store as defaultStore } from './store/index.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { ScrollToTop } from './components/common/Common.jsx';
import { AppRoutes } from './routes/AppRoutes.jsx';

export function AppProviders({ children, store = defaultStore }) {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </Provider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProviders>
          <ScrollToTop />
          <AppRoutes />
        </AppProviders>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
