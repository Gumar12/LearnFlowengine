import { NextResponse } from "next/server";

import { requireCurrentUser } from "../../../../lib/auth/session";
import { extractTextUploadFromFormData, type TextUploadErrorCode } from "../../../../lib/files/text-upload";
import {
  DeepSeekInvalidJsonError,
  DeepSeekNotConfiguredError,
  DeepSeekProviderError
} from "../../../../lib/ai/text/deepseek";
import { createLearningProfile } from "../../../../lib/ai/text/profile";
import { AIInvalidJsonError } from "../../../../lib/ai/text/schemas";
import { MAX_TEXT_UPLOAD_BYTES } from "../../../../lib/files/text-upload";

type ProfileRouteErrorCode =
  | "UNAUTHORIZED"
  | "CONTENT_LENGTH_REQUIRED"
  | "REQUEST_TOO_LARGE"
  | "INVALID_FORM_DATA"
  | TextUploadErrorCode
  | "AI_INVALID_JSON"
  | "AI_PROVIDER_ERROR"
  | "AI_NOT_CONFIGURED";

function errorResponse(code: ProfileRouteErrorCode, message: string, status: number) {
  return NextResponse.json(
    {
      error: {
        code,
        message
      }
    },
    { status }
  );
}

function isUnauthorizedError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown; status?: unknown }).code === "UNAUTHORIZED" &&
    (error as { status?: unknown }).status === 401
  );
}

function mapAiError(error: unknown) {
  if (error instanceof DeepSeekNotConfiguredError) {
    return errorResponse("AI_NOT_CONFIGURED", "AI provider is not configured.", 503);
  }

  if (error instanceof DeepSeekProviderError) {
    return errorResponse("AI_PROVIDER_ERROR", "AI provider request failed.", 502);
  }

  if (error instanceof DeepSeekInvalidJsonError || error instanceof AIInvalidJsonError) {
    return errorResponse("AI_INVALID_JSON", "AI provider returned invalid JSON.", 502);
  }

  throw error;
}

const maxMultipartRequestBytes = MAX_TEXT_UPLOAD_BYTES + 1024 * 1024;

function validateMultipartContentLength(request: Request) {
  const contentLength = request.headers.get("content-length");

  if (!contentLength) {
    return errorResponse("CONTENT_LENGTH_REQUIRED", "Content-Length is required for uploads.", 411);
  }

  const parsedLength = Number(contentLength);
  if (!Number.isFinite(parsedLength) || parsedLength < 0) {
    return errorResponse("INVALID_FORM_DATA", "Content-Length must be a valid byte count.", 400);
  }

  if (parsedLength > maxMultipartRequestBytes) {
    return errorResponse("REQUEST_TOO_LARGE", "Request body is too large.", 413);
  }

  return null;
}

export async function POST(request: Request) {
  try {
    await requireCurrentUser();
  } catch (error) {
    if (isUnauthorizedError(error)) {
      return errorResponse("UNAUTHORIZED", "Authentication required.", 401);
    }

    throw error;
  }

  const contentLengthError = validateMultipartContentLength(request);
  if (contentLengthError) {
    return contentLengthError;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("INVALID_FORM_DATA", "Request body must be multipart form data.", 400);
  }

  const upload = await extractTextUploadFromFormData(formData);
  if (!upload.ok) {
    return errorResponse(upload.code, upload.message, upload.status);
  }

  try {
    const profile = await createLearningProfile(upload.text);
    return NextResponse.json({
      profile,
      source: {
        text: upload.text,
        name: upload.fileName,
        extension: upload.extension
      }
    });
  } catch (error) {
    return mapAiError(error);
  }
}
