// Helper: render a component with Redux, contexts and a router.
import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProviders } from '../App.jsx';
import { createAppStore } from '../store/index.js';

export function renderWithProviders(ui, { route = '/', path = '*', store = createAppStore(), extraRoutes = null } = {}) {
  const result = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders store={store}>
        <Routes>
          <Route path={path} element={ui} />
          {extraRoutes}
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  return { ...result, store };
}

// Fake fetch Response
export const jsonResponse = (body, status = 200) => Promise.resolve({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});
