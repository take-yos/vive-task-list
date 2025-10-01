import { create } from 'zustand';

interface PreferenceState {
  enableClipboardMonitor: boolean;
  enableSmartSuggestions: boolean;
  toggleClipboardMonitor: () => void;
  toggleSmartSuggestions: () => void;
}

export const usePreferenceStore = create<PreferenceState>((set) => ({
  enableClipboardMonitor: false,
  enableSmartSuggestions: true,
  toggleClipboardMonitor: () =>
    set((state) => ({ enableClipboardMonitor: !state.enableClipboardMonitor })),
  toggleSmartSuggestions: () =>
    set((state) => ({ enableSmartSuggestions: !state.enableSmartSuggestions }))
}));
