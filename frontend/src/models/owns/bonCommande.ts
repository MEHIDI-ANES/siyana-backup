import { Audit } from './audit';
import Part from './part';
import { OwnUser } from '../user';

export type BonCommandeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export default interface BonCommande extends Audit {
  customId: string;
  date: string;
  part: Part;
  quantityRequested: number;
  reason: string;
  status: BonCommandeStatus;
  approvedBy: OwnUser;
}
