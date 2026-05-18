import { Audit } from './audit';
import WorkOrder from './workOrder';
import Asset from './asset';
import Location from './location';
import { OwnUser } from '../user';

export type ReportStatus = 'DRAFT' | 'SUBMITTED';

export default interface InterventionReport extends Audit {
  id: number;
  customId: string;
  workOrder: WorkOrder;
  technician: OwnUser;
  asset: Asset;
  location: Location;
  heureDeReprise: string;
  dureeIntervention: number;
  descriptionPanne: string;
  causeIdentifiee: string;
  actionEffectuee: string;
  feedback: string;
  status: ReportStatus;
}
