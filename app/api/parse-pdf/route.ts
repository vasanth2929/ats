import { type NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs"; // required for pdf-parse to work

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = "";

    if (file.type === "application/pdf") {
      const { default: pdf } = await import("pdf-parse");
      const data = await pdf(buffer); // ✅ fix: await
      extractedText = data.text;
    } else if (
      file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (file.type === "application/msword") {
      return NextResponse.json(
        {
          error: "DOC files are not supported. Please use DOCX format or copy-paste the text manually.",
          requiresManualInput: true,
        },
        { status: 400 }
      );
    } else {
      return NextResponse.json(
        {
          error: "Unsupported file type. Please use DOCX format or copy-paste the text manually.",
          requiresManualInput: true,
        },
        { status: 400 }
      );
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        {
          error: "No text content found in the file. Please copy-paste the text manually.",
          requiresManualInput: true,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      text: extractedText.trim(),
      filename: file.name,
      fileType: file.type,
    });
  } catch (error) {
    console.error("File parsing error:", error);
    return NextResponse.json(
      {
        error: "Failed to parse the file. Please copy-paste the text manually.",
        requiresManualInput: true,
      },
      { status: 500 }
    );
  }
}
