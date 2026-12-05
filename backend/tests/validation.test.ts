import {describe,it,expect} from 'vitest';
import {sectorSearchSchema,verifiedScheduleSchema} from '../src/validation';
describe('validaciones',()=>{
 it('acepta término de búsqueda',()=>expect(sectorSearchSchema.safeParse({q:'Centro'}).success).toBe(true));
 it('rechaza término vacío',()=>expect(sectorSearchSchema.safeParse({q:'  '}).success).toBe(false));
 it('impide esquema de horario no verificado',()=>expect(verifiedScheduleSchema.safeParse({sectorId:'00000000-0000-4000-8000-000000000001',days:['lunes'],timeWindow:'mañana',sourceId:'00000000-0000-4000-8000-000000000002',verificationStatus:'pending',updatedAt:'2026-12-03T12:00:00.000Z'}).success).toBe(false));
});