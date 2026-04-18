import type { UploadedDoc } from "../ui/chat.type";

export type SubmitFilesBodyType = {
  file:
    | string
    | {
        name: string;
        size?: number;
        content?: string;
      };
};

export type SubmitFilesResponseType = UploadedDoc;
