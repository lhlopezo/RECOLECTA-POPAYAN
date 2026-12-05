import {z} from 'zod';
export const sectorSearchSchema=z.object({q:z.string().trim().min(1).max(120)});
export const verifiedScheduleSchema=z.object({
 sectorId:z.string().uuid(),
 days:z.array(z.enum(['lunes','martes','miércoles','jueves','viernes','sábado','domingo'])).min(1),
 timeWindow:z.string().trim().min(1).max(100),
 sourceId:z.string().uuid(),
 verificationStatus:z.literal('verified'),
 updatedAt:z.string().datetime()
});