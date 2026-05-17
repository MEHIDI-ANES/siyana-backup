import File from './file';
import { AssetMiniDTO } from './asset';
import { LocationMiniDTO } from './location';
import { UserMiniDTO } from '../user';
import Team from './team';
import { Audit } from './audit';
import { CustomerMiniDTO } from './customer';
import { Priority } from './workOrder';
import { RequestPortalMiniDTO } from './requestPortal';

export type MaintenanceType =
  | 'CORRECTIVE'
  | 'PREVENTIVE_SYSTEMATIC'
  | 'PREVENTIVE_CONDITIONAL';

export interface WorkOrderBase extends Audit {
  title: string;
  id: number;
  description: string;
  estimatedStartDate: string;
  estimatedDuration: number;
  priority: Priority;
  maintenanceType: MaintenanceType | null;
  image: File;
  asset: AssetMiniDTO;
  location: LocationMiniDTO;
  primaryUser: UserMiniDTO;
  assignedTo: UserMiniDTO[];
  customers: CustomerMiniDTO[];
  dueDate: string;
  team: Team;
  files: File[];
  requestPortal: RequestPortalMiniDTO | null;
}

export interface WorkOrderBaseMiniDTO {
  id: number;
  title: string;
  dueDate: string;
  createdAt: string;
  priority: Priority;
}
