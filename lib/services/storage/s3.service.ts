// src/services/storage/s3.service.ts

import { uploadToS3 } from "@/lib/config/aws/s3.utils";
import { v4 as uuid } from "uuid";


// Considering userID 1 until we add a authentication flow
export const uploadUserAvatar = async (file: Buffer, userId: number = 1 ) => {
    const key = `users/avatar/userId/${uuid()}.jpg`;

    await uploadToS3({
        key,
        body: file,
        contentType: "image/jpeg",
    });

    return key;
};