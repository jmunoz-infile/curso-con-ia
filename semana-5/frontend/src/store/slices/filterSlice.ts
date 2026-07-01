import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { FilterState, TaskStatus, TaskPriority } from '@/types';

const initialState: FilterState = {
  projectId: null,
  sprintId: null,
  assignedTo: null,
  status: null,
  priority: null,
  tags: [],
};

const filterSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setProjectFilter: (state, action: PayloadAction<string | null>) => {
      state.projectId = action.payload;
    },
    setSprintFilter: (state, action: PayloadAction<string | null>) => {
      state.sprintId = action.payload;
    },
    setAssignedToFilter: (state, action: PayloadAction<string | null>) => {
      state.assignedTo = action.payload;
    },
    setStatusFilter: (state, action: PayloadAction<TaskStatus | null>) => {
      state.status = action.payload;
    },
    setPriorityFilter: (state, action: PayloadAction<TaskPriority | null>) => {
      state.priority = action.payload;
    },
    addTagFilter: (state, action: PayloadAction<string>) => {
      if (!state.tags.includes(action.payload)) {
        state.tags.push(action.payload);
      }
    },
    removeTagFilter: (state, action: PayloadAction<string>) => {
      state.tags = state.tags.filter((tag) => tag !== action.payload);
    },
    clearFilters: () => initialState,
  },
});

export const {
  setProjectFilter,
  setSprintFilter,
  setAssignedToFilter,
  setStatusFilter,
  setPriorityFilter,
  addTagFilter,
  removeTagFilter,
  clearFilters,
} = filterSlice.actions;
export default filterSlice.reducer;
