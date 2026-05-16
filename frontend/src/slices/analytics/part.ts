import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import api from '../../utils/api';
import {
  PartConsumptionsByAsset,
  PartConsumptionsByDate, PartConsumptionsByPart,
  PartStats
} from '../../models/owns/analytics/part';
import { revertAll } from 'src/utils/redux';

const basePath = 'analytics/parts';

interface PartStatstate {
  consumptionsOverview: PartStats;
  partConsumptionsByDate: PartConsumptionsByDate[];
  partConsumptionsByAsset: PartConsumptionsByAsset[];
  partConsumptionsByPart: PartConsumptionsByPart[];
  loading: Omit<Record<keyof PartStatstate, boolean>, 'loading'>;
}

type Operation = keyof PartStatstate;

const initialState: PartStatstate = {
  consumptionsOverview: {
    totalConsumptionCost: 0,
    consumedCount: 0
  },
  partConsumptionsByDate: [],
  partConsumptionsByAsset: [],
  partConsumptionsByPart: [],
  loading: {
    consumptionsOverview: false,
    partConsumptionsByDate: false,
    partConsumptionsByAsset: false,
    partConsumptionsByPart: false
  }
};

const slice = createSlice({
  name: 'overviewStats',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getOverview(
      state: PartStatstate,
      action: PayloadAction<{ stats: PartStats }>
    ) {
      const { stats } = action.payload;
      state.consumptionsOverview = stats;
    },
    getPartConsumptionsByDate(
      state: PartStatstate,
      action: PayloadAction<{ stats: PartConsumptionsByDate[] }>
    ) {
      const { stats } = action.payload;
      state.partConsumptionsByDate = stats;
    },
    getPartConsumptionsByAsset(
      state: PartStatstate,
      action: PayloadAction<{ stats: PartConsumptionsByAsset[] }>
    ) {
      const { stats } = action.payload;
      state.partConsumptionsByAsset = stats;
    },
    getPartConsumptionsByPart(
      state: PartStatstate,
      action: PayloadAction<{ stats: PartConsumptionsByPart[] }>
    ) {
      const { stats } = action.payload;
      state.partConsumptionsByPart = stats;
    },
    setLoading(
      state: PartStatstate,
      action: PayloadAction<{ loading: boolean; operation: Operation }>
    ) {
      const { loading, operation } = action.payload;
      state.loading[operation] = loading;
    }
  }
});

export const reducer = slice.reducer;

export const getPartConsumptionOverview = (start: Date, end: Date): AppThunk => async (dispatch) => {
  dispatch(
    slice.actions.setLoading({
      operation: 'consumptionsOverview',
      loading: true
    })
  );
  const stats = await api.post<PartStats>(`${basePath}/consumptions/overview`, { start, end });
  dispatch(slice.actions.getOverview({ stats }));
  dispatch(
    slice.actions.setLoading({
      operation: 'consumptionsOverview',
      loading: false
    })
  );
};
export const getPartConsumptionsByDate = (start: Date, end: Date): AppThunk => async (dispatch) => {
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByDate',
      loading: true
    })
  );
  const stats = await api.post<PartConsumptionsByDate[]>(
    `${basePath}/consumptions/date`, { start, end }
  );
  dispatch(slice.actions.getPartConsumptionsByDate({ stats }));
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByDate',
      loading: false
    })
  );
};

export const getPartConsumptionsByAsset = (start: Date, end: Date): AppThunk => async (dispatch) => {
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByAsset',
      loading: true
    })
  );
  const stats = await api.post<PartConsumptionsByAsset[]>(`${basePath}/consumptions/assets`, { start, end });
  dispatch(slice.actions.getPartConsumptionsByAsset({ stats }));
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByAsset',
      loading: false
    })
  );
};

export const getPartConsumptionsByPart = (start: Date, end: Date): AppThunk => async (dispatch) => {
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByPart',
      loading: true
    })
  );
  const stats = await api.post<PartConsumptionsByPart[]>(`${basePath}/consumptions/pareto`, { start, end });
  dispatch(slice.actions.getPartConsumptionsByPart({ stats }));
  dispatch(
    slice.actions.setLoading({
      operation: 'partConsumptionsByPart',
      loading: false
    })
  );
};

export default slice;
