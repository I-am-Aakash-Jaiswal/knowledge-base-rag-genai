import { z } from 'zod'
import { JOB_STATUS, JOB_STEP } from './ingestion.type';

export const ingestionSchema = z.object({
    id: z.string(),
    status: z.enum(JOB_STATUS),
    currentStep: z.enum(JOB_STEP),

    progress: z.number().min(0).max(100),
    error: z.string().nullable(),

    meta: z.object({
        fileName: z.string(),
        fileSize: z.number(),
        mimeType: z.string(),
    }),

    createdAt: z.date(),
    updatedAt: z.date(),
});
