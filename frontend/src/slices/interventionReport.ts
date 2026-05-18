import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import InterventionReport from '../models/owns/interventionReport';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';

const basePath = 'intervention-reports';

interface InterventionReportState {
  interventionReports: InterventionReport[];
  singleReport: InterventionReport;
  loadingGet: boolean;
}

const initialState: InterventionReportState = {
  interventionReports: [],
  singleReport: null,
  loadingGet: false
};

const slice = createSlice({
  name: 'interventionReports',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getReports(
      state: InterventionReportState,
      action: PayloadAction<{ reports: InterventionReport[] }>
    ) {
      state.interventionReports = action.payload.reports;
      state.loadingGet = false;
    },
    getSingleReport(
      state: InterventionReportState,
      action: PayloadAction<{ report: InterventionReport }>
    ) {
      state.singleReport = action.payload.report;
    },
    addReport(
      state: InterventionReportState,
      action: PayloadAction<{ report: InterventionReport }>
    ) {
      state.interventionReports = [
        action.payload.report,
        ...state.interventionReports
      ];
    },
    setLoading(state: InterventionReportState, action: PayloadAction<boolean>) {
      state.loadingGet = action.payload;
    }
  }
});

export const getInterventionReports =
  (isAdmin: boolean): AppThunk =>
  async (dispatch) => {
    dispatch(slice.actions.setLoading(true));
    const reports = await api.get<InterventionReport[]>(
      isAdmin ? basePath : `${basePath}/my`
    );
    dispatch(slice.actions.getReports({ reports }));
  };

export const getSingleInterventionReport =
  (id: number): AppThunk =>
  async (dispatch) => {
    const report = await api.get<InterventionReport>(`${basePath}/${id}`);
    dispatch(slice.actions.getSingleReport({ report }));
  };

export const createInterventionReport =
  (dto: {
    workOrderId: number;
    descriptionPanne: string;
    causeIdentifiee: string;
    actionEffectuee: string;
    feedback: string;
  }): AppThunk =>
  async (dispatch) => {
    const report = await api.post<InterventionReport>(basePath, dto);
    dispatch(slice.actions.addReport({ report }));
    return report;
  };

export const { reducer } = slice;
export default slice;
