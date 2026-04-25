import { configureStore } from '@reduxjs/toolkit';
import experimentsReducer from './experimentsSlice';
import simulationReducer from './simulationSlice';

export const store = configureStore({
  reducer: {
    experiments: experimentsReducer,
    simulation: simulationReducer,
  },
});
