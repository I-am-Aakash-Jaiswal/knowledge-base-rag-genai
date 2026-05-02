export type TestLlmBodyType = {
  productImageUrl: string;
  fullBodyImage: File;
};

export type TestLlmResponseType = {
  success: boolean;
  message: string;
  productImageUrl: string;
  fileName: string;
  uploadedImageUrl: string;
};
