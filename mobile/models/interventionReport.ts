import { Audit } from './audit';
import WorkOrder from './workOrder';
import { AssetMiniDTO } from './asset';
import { LocationMiniDTO } from './location';
import { OwnUser } from './user';

export type ReportStatus = 'DRAFT' | 'SUBMITTED';

export default interface InterventionReport extends Audit {
  customId: string;
  workOrder: WorkOrder;
  technician: OwnUser;
  asset: AssetMiniDTO | null;
  location: LocationMiniDTO | null;
  heureDeReprise: string | null;
  dureeIntervention: number;
  descriptionPanne: string;
  causeIdentifiee: string;
  actionEffectuee: string;
  feedback: string;
  status: ReportStatus;
}
