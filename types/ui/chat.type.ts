export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type UploadedDoc = {
  id: string;
  name: string;
  sizeLabel: string;
};


