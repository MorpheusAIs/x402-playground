import { NextResponse } from "next/server";

export async function GET() {
  try {
    const response = await fetch("https://active.mor.org/active_models.json", {
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.statusText}`);
    }

    const data = await response.json();

    // Filter for LLM models only
    if (data.models && Array.isArray(data.models)) {
      const llmModels = data.models
        .filter((model: any) => model.ModelType === "LLM")
        .map((model: any) => ({
          id: model.Name,
          name: model.Name,
        }));

      return NextResponse.json({ models: llmModels });
    }

    return NextResponse.json({ models: [] });
  } catch (error) {
    console.error("Error fetching Morpheus models:", error);
    return NextResponse.json(
      { error: "Failed to fetch models" },
      { status: 500 }
    );
  }
}

