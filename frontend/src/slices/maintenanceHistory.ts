import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';
import { AssetMiniDTO } from '../models/owns/asset';
import { LocationMiniDTO } from '../models/owns/location';
import { PartMiniDTO } from '../models/owns/part';
import { UserMiniDTO } from '../models/user';

export interface PartQuantityMiniDTO {
  quantity: number;
  part: PartMiniDTO;
}

export interface MaintenanceHistoryRecord {
  id: number;
  customId?: string;
  title?: string;
  startedAt: string;
  completedOn: string;
  location: LocationMiniDTO;
  asset: AssetMiniDTO;
  type: 'corrective' | 'preventive';
  maintenanceType?: string;
  description?: string;
  cause?: string;
  actionsTaken?: string;
  parts: PartQuantityMiniDTO[];
  primaryUser?: UserMiniDTO;
  feedback?: string;
  downtime?: number; // seconds, from intervention report
}

export interface MaintenanceHistoryFilters {
  location_id?: number;
  asset_id?: number;
  type?: string;
  part_id?: number;
  cause?: string;
  date_from?: string;
  date_to?: string;
}

interface MaintenanceHistoryState {
  records: MaintenanceHistoryRecord[];
  loadingGet: boolean;
  searched: boolean;
}

const initialState: MaintenanceHistoryState = {
  records: [],
  loadingGet: false,
  searched: false
};

const slice = createSlice({
  name: 'maintenanceHistory',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getRecords(
      state: MaintenanceHistoryState,
      action: PayloadAction<{ records: MaintenanceHistoryRecord[] }>
    ) {
      state.records = action.payload.records;
      state.searched = true;
    },
    setLoadingGet(
      state: MaintenanceHistoryState,
      action: PayloadAction<{ loading: boolean }>
    ) {
      state.loadingGet = action.payload.loading;
    }
  }
});

export const reducer = slice.reducer;

export const getMaintenanceHistory =
  (filters: MaintenanceHistoryFilters): AppThunk =>
  async (dispatch) => {
    try {
      dispatch(slice.actions.setLoadingGet({ loading: true }));
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, String(value));
        }
      });
      const records = await api.get<MaintenanceHistoryRecord[]>(
        `maintenance-history?${params.toString()}`
      );
      console.log('[MaintenanceHistory] API response:', records);
      console.log('[MaintenanceHistory] Is array:', Array.isArray(records), 'Length:', Array.isArray(records) ? records.length : 'N/A');
      if (Array.isArray(records) && records.length > 0) {
        console.log('[MaintenanceHistory] First record keys:', Object.keys(records[0]));
        console.log('[MaintenanceHistory] First record:', records[0]);
      }
      const safeRecords = Array.isArray(records) ? records : [];
      dispatch(slice.actions.getRecords({ records: safeRecords }));
    } catch (err) {
      console.error('[MaintenanceHistory] API error:', err);
      dispatch(slice.actions.getRecords({ records: [] }));
    } finally {
      dispatch(slice.actions.setLoadingGet({ loading: false }));
    }
  };

export default slice;
