import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface SettingsState {
  theme: "dark";
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  bandwidthLimitKbps: number | null;
  debugMode: boolean;
}

const initialState: SettingsState = {
  theme: "dark",
  notificationsEnabled: true,
  soundEnabled: true,
  bandwidthLimitKbps: null,
  debugMode: false
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<"dark">) => {
      state.theme = action.payload;
    },
    setNotificationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.notificationsEnabled = action.payload;
    },
    setSoundEnabled: (state, action: PayloadAction<boolean>) => {
      state.soundEnabled = action.payload;
    },
    setBandwidthLimitKbps: (state, action: PayloadAction<number | null>) => {
      state.bandwidthLimitKbps = action.payload;
    },
    setDebugMode: (state, action: PayloadAction<boolean>) => {
      state.debugMode = action.payload;
    }
  }
});

export const {
  setTheme,
  setNotificationsEnabled,
  setSoundEnabled,
  setBandwidthLimitKbps,
  setDebugMode
} = settingsSlice.actions;

export const settingsReducer = settingsSlice.reducer;
