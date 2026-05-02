import type { TestLlmBodyType, TestLlmResponseType } from "@/types/api/test-llm.type";
import { getPresignedGetUrl } from "@/lib/config/aws/s3.utils";
import { uploadTestLlmImage } from "@/lib/services/storage/s3.service";

function delay(durationMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

export async function testLlmService(
  body: TestLlmBodyType
): Promise<TestLlmResponseType> {
  const fileBuffer = Buffer.from(await body.fullBodyImage.arrayBuffer());
  const uploadedKey = await uploadTestLlmImage({
    file: fileBuffer,
    contentType: body.fullBodyImage.type || undefined,
  });
  const uploadedImageUrl = await getPresignedGetUrl(uploadedKey);

  await delay(20_000);

  return {
    success: true,
    message: "Dummy try-on request completed after 20 seconds.",
    productImageUrl: body.productImageUrl,
    fileName: body.fullBodyImage.name,
    uploadedImageUrl,
  };
}
