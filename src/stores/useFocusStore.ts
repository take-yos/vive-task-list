import { create } from 'zustand';

interface FocusState {
  isFocusMode: boolean;
  remainingMinutes: number;
  startFocusMode: (durationMinutes: number) => void;
  stopFocusMode: () => void;
}

export const useFocusStore = create<FocusState>((set) => ({
  isFocusMode: false,
  remainingMinutes: 0,
  startFocusMode: (durationMinutes) =>
    set({
      isFocusMode: true,
      remainingMinutes: durationMinutes
    }),
  stopFocusMode: () =>
    set({
      isFocusMode: false,
      remainingMinutes: 0
    })
}));
