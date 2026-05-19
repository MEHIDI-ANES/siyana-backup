import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AppThunk } from 'src/store';
import BonCommande from '../models/owns/bonCommande';
import api from '../utils/api';
import { revertAll } from 'src/utils/redux';

const basePath = 'bonCommande';

interface BonCommandeState {
  bonCommandes: BonCommande[];
  loadingGet: boolean;
}

const initialState: BonCommandeState = {
  bonCommandes: [],
  loadingGet: false
};

const slice = createSlice({
  name: 'bonCommandes',
  initialState,
  extraReducers: (builder) => builder.addCase(revertAll, () => initialState),
  reducers: {
    getBonCommandes(
      state: BonCommandeState,
      action: PayloadAction<{ bonCommandes: BonCommande[] }>
    ) {
      state.bonCommandes = action.payload.bonCommandes;
      state.loadingGet = false;
    },
    addBonCommande(
      state: BonCommandeState,
      action: PayloadAction<{ bonCommande: BonCommande }>
    ) {
      state.bonCommandes = [action.payload.bonCommande, ...state.bonCommandes];
    },
    updateBonCommande(
      state: BonCommandeState,
      action: PayloadAction<{ bonCommande: BonCommande }>
    ) {
      state.bonCommandes = state.bonCommandes.map((bc) =>
        bc.id === action.payload.bonCommande.id ? action.payload.bonCommande : bc
      );
    },
    setLoading(state: BonCommandeState, action: PayloadAction<boolean>) {
      state.loadingGet = action.payload;
    }
  }
});

export const getBonCommandes = (): AppThunk => async (dispatch) => {
  dispatch(slice.actions.setLoading(true));
  const bonCommandes = await api.get<BonCommande[]>(basePath);
  dispatch(slice.actions.getBonCommandes({ bonCommandes }));
};

export const createBonCommande =
  (dto: {
    partId: number;
    quantityRequested: number;
    reason?: string;
  }): AppThunk =>
  async (dispatch) => {
    const bonCommande = await api.post<BonCommande>(basePath, dto);
    dispatch(slice.actions.addBonCommande({ bonCommande }));
    return bonCommande;
  };

export const approveBonCommande =
  (id: number): AppThunk =>
  async (dispatch) => {
    const bonCommande = await api.put<BonCommande>(`${basePath}/${id}/approve`, {});
    dispatch(slice.actions.updateBonCommande({ bonCommande }));
    return bonCommande;
  };

export const rejectBonCommande =
  (id: number): AppThunk =>
  async (dispatch) => {
    const bonCommande = await api.put<BonCommande>(`${basePath}/${id}/reject`, {});
    dispatch(slice.actions.updateBonCommande({ bonCommande }));
    return bonCommande;
  };

export const { reducer } = slice;
export default slice;
