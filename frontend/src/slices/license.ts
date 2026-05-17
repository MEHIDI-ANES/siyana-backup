import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';
import { LicenseEntitlement, LicensingState } from '../models/owns/license';

const basePath = 'license';
interface LicenseState {
  state: LicensingState;
}

const ALL_ENTITLEMENTS: LicenseEntitlement[] = [
  'SSO', 'WORK_ORDER_HISTORY', 'WORKFLOW', 'MULTI_INSTANCE', 'WEBHOOK',
  'BRANDING', 'NFC_BARCODE', 'CUSTOM_ROLES', 'FILE_ATTACHMENTS', 'TIME_TRACKING',
  'COST_TRACKING', 'WORK_ORDER_LINKING', 'SIGNATURE_CAPTURE', 'PM_CALENDAR',
  'CONDITION_BASED_PM', 'ASSET_HIERARCHY', 'ASSET_DOWNTIME', 'LOW_STOCK_ALERTS',
  'PARTS_COST_TRACKING', 'CUSTOMER_VENDOR', 'FIELD_CONFIGURATION', 'VOICE_NOTES',
  'ADVANCED_ANALYTICS', 'API_ACCESS', 'UNLIMITED_ASSETS', 'UNLIMITED_LOCATIONS',
  'UNLIMITED_PARTS', 'UNLIMITED_PM_SCHEDULES', 'UNLIMITED_ACTIVE_WORK_ORDERS',
  'UNLIMITED_CHECKLIST', 'UNLIMITED_METERS'
];

const initialState: LicenseState = {
  state: {
    valid: true,
    entitlements: ALL_ENTITLEMENTS,
    expirationDate: null,
    planName: 'Enterprise'
  }
};

const slice = createSlice({
  name: 'license',
  initialState,
  reducers: {
    getLicenseValidity(
      state: LicenseState,
      action: PayloadAction<LicenseState['state']>
    ) {
      state.state = action.payload;
    }
  }
});

export const reducer = slice.reducer;

export const getLicenseValidity = (): AppThunk => async (dispatch) => {
  const response = await api.get<LicenseState['state']>(`${basePath}/state`);
  dispatch(slice.actions.getLicenseValidity(response));
};

export default slice;
