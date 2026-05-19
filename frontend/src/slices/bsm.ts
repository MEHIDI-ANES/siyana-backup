import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import BSM from '../models/owns/bsm';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';

const basePath = 'bsm';

interface BSMState {
  bsms: BSM[];
  singleBSM: BSM;
  loadingGet: boolean;
}

const initialState: BSMState = {
  bsms: [],
  singleBSM: null,
  loadingGet: false
};

const slice = createSlice({
  name: 'bsms',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getBSMs(state: BSMState, action: PayloadAction<{ bsms: BSM[] }>) {
      state.bsms = action.payload.bsms;
      state.loadingGet = false;
    },
    getSingleBSM(state: BSMState, action: PayloadAction<{ bsm: BSM }>) {
      state.singleBSM = action.payload.bsm;
    },
    addBSM(state: BSMState, action: PayloadAction<{ bsm: BSM }>) {
      state.bsms = [action.payload.bsm, ...state.bsms];
    },
    updateBSM(state: BSMState, action: PayloadAction<{ bsm: BSM }>) {
      state.bsms = state.bsms.map((b) =>
        b.id === action.payload.bsm.id ? action.payload.bsm : b
      );
      if (state.singleBSM?.id === action.payload.bsm.id) {
        state.singleBSM = action.payload.bsm;
      }
    },
    setLoading(state: BSMState, action: PayloadAction<boolean>) {
      state.loadingGet = action.payload;
    }
  }
});

export const getBSMs = (): AppThunk => async (dispatch) => {
  dispatch(slice.actions.setLoading(true));
  const bsms = await api.get<BSM[]>(basePath);
  dispatch(slice.actions.getBSMs({ bsms }));
};

export const getSingleBSM =
  (id: number): AppThunk =>
  async (dispatch) => {
    const bsm = await api.get<BSM>(`${basePath}/${id}`);
    dispatch(slice.actions.getSingleBSM({ bsm }));
  };

export const createBSM =
  (dto: {
    workOrderId?: number | null;
    technicianId: number;
    parts?: { partId: number; quantityNeeded: number }[];
  }): AppThunk =>
  async (dispatch) => {
    const bsm = await api.post<BSM>(basePath, dto);
    dispatch(slice.actions.addBSM({ bsm }));
    return bsm;
  };

export const createBSMFromWorkOrder =
  (workOrderId: number): AppThunk =>
  async (dispatch) => {
    const bsm = await api.post<BSM>(`${basePath}/from-work-order/${workOrderId}`, {});
    dispatch(slice.actions.addBSM({ bsm }));
    return bsm;
  };

export const approveBSM =
  (id: number): AppThunk =>
  async (dispatch) => {
    const bsm = await api.put<BSM>(`${basePath}/${id}/approve`, {});
    dispatch(slice.actions.updateBSM({ bsm }));
    return bsm;
  };

export const rejectBSM =
  (id: number): AppThunk =>
  async (dispatch) => {
    const bsm = await api.put<BSM>(`${basePath}/${id}/reject`, {});
    dispatch(slice.actions.updateBSM({ bsm }));
    return bsm;
  };

export const { reducer } = slice;
export default slice;
