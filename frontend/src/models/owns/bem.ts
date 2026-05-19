import { Audit } from './audit';
import Part from './part';

export default interface BEM extends Audit {
  customId: string;
  date: string;
  part: Part;
  quantityReceived: number;
  supplier: string;
}
