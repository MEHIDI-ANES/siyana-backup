import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import BEM from '../models/owns/bem';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';

const basePath = 'bem';

interface BEMState {
  bems: BEM[];
  loadingGet: boolean;
}

const initialState: BEMState = {
  bems: [],
  loadingGet: false
};

const slice = createSlice({
  name: 'bems',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getBEMs(state: BEMState, action: PayloadAction<{ bems: BEM[] }>) {
      state.bems = action.payload.bems;
      state.loadingGet = false;
    },
    addBEM(state: BEMState, action: PayloadAction<{ bem: BEM }>) {
      state.bems = [action.payload.bem, ...state.bems];
    },
    setLoading(state: BEMState, action: PayloadAction<boolean>) {
      state.loadingGet = action.payload;
    }
  }
});

export const getBEMs = (): AppThunk => async (dispatch) => {
  dispatch(slice.actions.setLoading(true));
  const bems = await api.get<BEM[]>(basePath);
  dispatch(slice.actions.getBEMs({ bems }));
};

export const createBEM =
  (dto: {
    partId: number;
    quantityReceived: number;
    supplier?: string;
  }): AppThunk =>
  async (dispatch) => {
    const bem = await api.post<BEM>(basePath, dto);
    dispatch(slice.actions.addBEM({ bem }));
    return bem;
  };

export const { reducer } = slice;
export default slice;
