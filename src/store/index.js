import { configureStore } from '@reduxjs/toolkit';
import experimentsReducer from './experimentsSlice';
import simulationReducer from './simulationSlice';
import marketReducer from './marketSlice';
import portfolioReducer from './portfolioSlice';

export const store = configureStore({
  reducer: {
    experiments: experimentsReducer,
    simulation: simulationReducer,
    market: marketReducer,
    portfolio: portfolioReducer,
  },
});
