export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type UploadedDoc = {
  id: string;
  name: string;
  sizeLabel: string;
  sizeBytes?: number;
  mimeType?: string;
  storedPath?: string;
  sha256?: string;
  file?: File;
};

