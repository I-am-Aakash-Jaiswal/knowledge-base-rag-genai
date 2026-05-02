// src/lib/aws/s3.ts
import { S3Client } from "@aws-sdk/client-s3";
import { env } from "../env";

const s3 = new S3Client({
    region: env.AWS_REGION,
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
    },
});

const BUCKET = env.AWS_BUCKET_NAME!;

export { s3, BUCKET };