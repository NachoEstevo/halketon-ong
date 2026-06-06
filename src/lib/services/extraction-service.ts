import "server-only";

import type { ExtractedActivityReport } from "@/lib/domain/types";
import { extractActivityReportWithOpenAI } from "@/lib/services/openai-extractor";

export async function extractActivityReport(
  text: string
): Promise<ExtractedActivityReport> {
  return extractActivityReportWithOpenAI({ text });
}
