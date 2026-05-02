import type { TestLlmBodyType, TestLlmResponseType } from "@/types/api/test-llm.type";

function delay(durationMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

export async function testLlmService(
  body: TestLlmBodyType
): Promise<TestLlmResponseType> {
  await delay(20_000);

  return {
    success: true,
    message: "Dummy try-on request completed after 20 seconds.",
    productImageUrl: body.productImageUrl,
    fileName: body.fullBodyImage.name,
  };
}
