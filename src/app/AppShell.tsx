import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { BoardRoute } from './routes/BoardRoute';
import { SettingsRoute } from './routes/SettingsRoute';
import { HotkeyProvider } from './providers/HotkeyProvider';
import { StoreProvider } from './providers/StoreProvider';

export function AppShell() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <HotkeyProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/board" replace />} />
            <Route path="/board" element={<BoardRoute />} />
            <Route path="/settings" element={<SettingsRoute />} />
          </Routes>
        </HotkeyProvider>
      </StoreProvider>
    </BrowserRouter>
  );
}
