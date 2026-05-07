import { renderToBuffer } from "@react-pdf/renderer";
import { DocumentPdf } from "./DocumentPdf";
import type {
  AppSettings,
  ClientForDoc,
  DocumentItem,
  DocumentRow,
} from "../types";

export async function renderDocumentPdf(args: {
  document: DocumentRow;
  items: DocumentItem[];
  client: ClientForDoc;
  settings: AppSettings;
}): Promise<Buffer> {
  return renderToBuffer(<DocumentPdf {...args} />);
}
