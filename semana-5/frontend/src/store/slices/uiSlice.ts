import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  sidebarOpen: boolean;
  taskModalOpen: boolean;
  selectedTaskId: string | null;
  notificationsOpen: boolean;
}

const initialState: UIState = {
  sidebarOpen: true,
  taskModalOpen: false,
  selectedTaskId: null,
  notificationsOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    openTaskModal: (state, action: PayloadAction<string>) => {
      state.taskModalOpen = true;
      state.selectedTaskId = action.payload;
    },
    closeTaskModal: (state) => {
      state.taskModalOpen = false;
      state.selectedTaskId = null;
    },
    toggleNotifications: (state) => {
      state.notificationsOpen = !state.notificationsOpen;
    },
    setNotificationsOpen: (state, action: PayloadAction<boolean>) => {
      state.notificationsOpen = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  openTaskModal,
  closeTaskModal,
  toggleNotifications,
  setNotificationsOpen,
} = uiSlice.actions;
export default uiSlice.reducer;
