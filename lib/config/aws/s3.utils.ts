import {
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";
import { s3, BUCKET } from "./s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const uploadToS3 = async ({
    key,
    body,
    contentType,
}: {
    key: string;
    body: Buffer | Uint8Array;
    contentType?: string;
}) => {
    await s3.send(
        new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: body,
            ContentType: contentType,
        })
    );

    return key;
};

export const deleteFromS3 = async (key: string) => {
    await s3.send(
        new DeleteObjectCommand({
            Bucket: BUCKET,
            Key: key,
        })
    );
};


export const getPresignedGetUrl = async (
    key: string,
    expiresIn = 60 * 5 // 5 mins
) => {
    const command = new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
    });

    return await getSignedUrl(s3, command, { expiresIn });
};

