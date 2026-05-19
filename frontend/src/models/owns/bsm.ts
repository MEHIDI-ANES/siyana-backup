import { Audit } from './audit';
import WorkOrder from './workOrder';
import { OwnUser } from '../user';
import Part from './part';

export type BSMStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface BSMPart {
  id: number;
  part: Part;
  quantityNeeded: number;
}

export default interface BSM extends Audit {
  customId: string;
  date: string;
  workOrder: WorkOrder;
  technician: OwnUser;
  status: BSMStatus;
  parts: BSMPart[];
}
