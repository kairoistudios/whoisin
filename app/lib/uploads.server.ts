import { createId } from "./ids";

/** Architecture §6 default cap for existing-contract PDFs. */
export const EXISTING_CONTRACT_MAX_BYTES = 10 * 1024 * 1024;
export const EXISTING_CONTRACT_PDF_MIME = "application/pdf";

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46]; // %PDF

export type ExistingContractUpload = {
  contentType: string | null | undefined;
  bytes: Uint8Array;
  size?: number;
};

export function existingContractStorageKey(
  communityId: string,
  objectId = createId(),
): string {
  return `${communityId}/existing-contracts/${objectId}.pdf`;
}

export function validateExistingContractUpload(
  input: ExistingContractUpload,
): { ok: true } | { ok: false; message: string } {
  const size = input.size ?? input.bytes.byteLength;
  if (size <= 0 || input.bytes.byteLength <= 0) {
    return { ok: false, message: "Upload a PDF file." };
  }
  if (size > EXISTING_CONTRACT_MAX_BYTES || input.bytes.byteLength > EXISTING_CONTRACT_MAX_BYTES) {
    return { ok: false, message: "PDF uploads must be 10 MB or smaller." };
  }
  const mime = input.contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mime !== EXISTING_CONTRACT_PDF_MIME) {
    return { ok: false, message: "Existing-contract uploads must be PDF files." };
  }
  if (
    input.bytes.byteLength < PDF_MAGIC.length ||
    PDF_MAGIC.some((byte, index) => input.bytes[index] !== byte)
  ) {
    return { ok: false, message: "Existing-contract uploads must be PDF files." };
  }
  return { ok: true };
}
