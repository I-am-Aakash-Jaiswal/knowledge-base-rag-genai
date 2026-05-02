import { uploadToS3 } from "@/lib/config/aws/s3.utils";
import { v4 as uuid } from "uuid";

// Considering userID 1 until we add a authentication flow
export const uploadUserAvatar = async (file: Buffer) => {
    const key = `users/avatar/userId/${uuid()}.jpg`;

    await uploadToS3({
        key,
        body: file,
        contentType: "image/jpeg",
    });

    return key;
};

export const uploadTestLlmImage = async ({
    file,
    contentType,
}: {
    file: Buffer;
    contentType?: string;
}) => {
    const key = `uploads/test-llm/images/${uuid()}`;

    await uploadToS3({
        key,
        body: file,
        contentType,
    });

    return key;
};
