import type { IngestionDoc } from "@/modules/ingestion/ingestion.type";

export type SubmitFilesBodyType = {
  file:
    | string
    | {
        name: string;
        size?: number;
        content?: string;
        type?: string;
      };
};

export type SubmitFilesResponseType = IngestionDoc;

export type SubmitFilesStatusResponseType = IngestionDoc;
