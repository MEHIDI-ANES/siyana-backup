import { Audit } from './audit';
import { VendorMiniDTO } from './vendor';
import { AssetMiniDTO } from './asset';
import { LocationMiniDTO } from './location';
import File from './file';

export default interface Part extends Audit {
  files: File[];
  id: number;
  name: string;
  cost: number;
  quantity: number;
  minQuantity: number;
  barcode: string;
  nonStock: boolean;
  additionalInfos: string;
  image: File | null;
  description: string;
  vendors: VendorMiniDTO[];
  assets: AssetMiniDTO[];
  location: LocationMiniDTO | null;
  openWorkOrders: number;
  unit: string;
}
export interface PartMiniDTO {
  unit: string;
  name: string;
  id: number;
  cost: number;
  description: string;
}
