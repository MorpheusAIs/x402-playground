import { convertToModelMessages, stepCountIs, streamText, UIMessage } from "ai";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { experimental_createMCPClient as createMCPClient } from "ai";
import { withPayment } from "x402-mcp";
import { tool } from "ai";
import { openai, createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import z from "zod";
import { getOrCreatePurchaserAccount } from "@/lib/accounts";
import { env } from "@/lib/env";
import type { Account } from "viem";

export const maxDuration = 30;

// Helper function to create model instance based on provider
function createModel(modelName: string) {
  // Check if it's a Morpheus model (e.g., "llama-3.3-70b:web")
  if (modelName.includes(':') || modelName.startsWith('llama-') || modelName.includes('qwen') || modelName.includes('mistral') || modelName.includes('venice')) {
    if (!env.MORPHEUS_AI_API_KEY) {
      throw new Error("MORPHEUS_AI_API_KEY is required when using Morpheus provider. Please add your API key to the .env file.");
    }
    console.log("[MORPHEUS] Using Morpheus API with model:", modelName);
    console.log("[MORPHEUS] API Key present:", !!env.MORPHEUS_AI_API_KEY);
    
    // Use createOpenAICompatible which is designed for OpenAI-compatible APIs
    // This properly handles standard OpenAI streaming format that Morpheus uses
    const morpheus = createOpenAICompatible({
      name: 'morpheus',
      apiKey: env.MORPHEUS_AI_API_KEY,
      baseURL: "https://api.mor.org/api/v1",
      fetch: async (url, init) => {
        console.log("[MORPHEUS FETCH] URL:", url);
        console.log("[MORPHEUS FETCH] Method:", init?.method);
        
        // Log the request body
        if (init?.body) {
          try {
            const bodyObj = JSON.parse(init.body as string);
            console.log("[MORPHEUS REQUEST] Body:", JSON.stringify(bodyObj, null, 2));
          } catch (e) {
            console.log("[MORPHEUS REQUEST] Body (raw):", init.body?.toString().substring(0, 500));
          }
        }
        
        const response = await fetch(url, init);
        console.log("[MORPHEUS FETCH] Response status:", response.status);
        console.log("[MORPHEUS FETCH] Response headers:", Object.fromEntries(response.headers.entries()));
        
        const contentType = response.headers.get('content-type');
        
        if (contentType?.includes('text/event-stream') && response.body) {
          console.log("[MORPHEUS FETCH] Streaming response - fixing incremental tool call format");
          
          let toolCallBuffer: { [key: string]: { id: string; name: string; arguments: string } } = {};
          
          // Create a transform stream to fix Morpheus's incremental tool call argument streaming
          const transformStream = new TransformStream({
            transform(chunk, controller) {
              const text = new TextDecoder().decode(chunk);
              console.log("[MORPHEUS STREAM CHUNK]:", text.substring(0, 300));
              
              // Log full chunk if it looks important (tool calls, errors, finish)
              if (text.includes('tool_calls') || text.includes('finish_reason') || text.includes('error')) {
                console.log("[MORPHEUS FULL CHUNK]:", text);
              }
              
              // Split by lines to process each SSE message
              const lines = text.split('\n');
              let modifiedChunk = '';
              
              for (const line of lines) {
                // Skip empty lines
                if (!line.trim()) {
                  modifiedChunk += line + '\n';
                  continue;
                }
                
                // Filter out error JSON objects that aren't part of SSE format
                if (line.startsWith('{') && line.includes('"error"')) {
                  console.log("[MORPHEUS FIX] Filtering out error line:", line);
                  continue;
                }
                
                if (!line.startsWith('data: ')) {
                  modifiedChunk += line + '\n';
                  continue;
                }
                
                const dataStr = line.substring(6); // Remove "data: " prefix
                
                if (dataStr === '[DONE]') {
                  modifiedChunk += line + '\n';
                  continue;
                }
                
                try {
                  const data = JSON.parse(dataStr);
                  
                  // Check if this chunk contains a tool_calls delta
                  if (data.choices?.[0]?.delta?.tool_calls) {
                    const toolCalls = data.choices[0].delta.tool_calls;
                    
                    for (const toolCall of toolCalls) {
                      const index = toolCall.index || 0;
                      const key = `${index}`;
                      
                      // Initialize buffer for this tool call if not exists
                      if (!toolCallBuffer[key]) {
                        toolCallBuffer[key] = {
                          id: toolCall.id || '',
                          name: toolCall.function?.name || '',
                          arguments: ''
                        };
                      }
                      
                      // Update buffer
                      if (toolCall.id) toolCallBuffer[key].id = toolCall.id;
                      if (toolCall.function?.name) toolCallBuffer[key].name = toolCall.function.name;
                      
                      // Handle arguments
                      if (toolCall.function?.arguments !== undefined) {
                        // Remove the initial empty object (Morpheus quirk) but keep the metadata
                        if (toolCall.function.arguments === '{}' && toolCallBuffer[key].arguments === '') {
                          console.log("[MORPHEUS FIX] Removing initial empty '{}' arguments but keeping metadata");
                          // Delete the arguments field so AI SDK gets metadata without the empty {}
                          delete toolCall.function.arguments;
                        } else {
                          // Track arguments in buffer for real argument chunks
                          toolCallBuffer[key].arguments += toolCall.function.arguments;
                        }
                      }
                    }
                  }
                  
                  // Always add the chunk (we modified it in-place if needed)
                  modifiedChunk += 'data: ' + JSON.stringify(data) + '\n';
                } catch (e) {
                  // If parsing fails, pass through unchanged
                  modifiedChunk += line + '\n';
                }
              }
              
              // Encode and pass through
              controller.enqueue(new TextEncoder().encode(modifiedChunk));
            }
          });
          
          // Return a new response with the transformed stream
          return new Response(response.body.pipeThrough(transformStream), {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
        }
        
        return response;
      },
    });
    
    return morpheus(modelName);
  }

  // Parse provider from model name if it contains a "/" (e.g., "openai/gpt-4")
  let provider: string;
  let actualModelName: string;

  if (modelName.includes('/')) {
    [provider, actualModelName] = modelName.split('/', 2);
  } else {
    // Use environment variable as fallback
    provider = env.AI_PROVIDER;
    actualModelName = modelName;
  }

  switch (provider) {
    case "openai":
      if (!env.OPENAI_API_KEY) {
        throw new Error("OPENAI_API_KEY is required when using OpenAI provider");
      }
      return openai(actualModelName);
    case "anthropic":
      if (!env.ANTHROPIC_API_KEY) {
        throw new Error("ANTHROPIC_API_KEY is required when using Anthropic provider");
      }
      return anthropic(actualModelName);
    case "google":
      if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is required when using Google provider");
      }
      return google(actualModelName);
    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}

export const POST = async (request: Request) => {
  try {
    const { messages, model }: { messages: UIMessage[]; model: string } =
      await request.json();

    const serverAccount = await getOrCreatePurchaserAccount();
    const account = await serverAccount.useNetwork(env.NETWORK);

    const mcpClient = await createMCPClient({
      transport: new StreamableHTTPClientTransport(new URL("/mcp", env.URL)),
    }).then((client) => withPayment(client, { account: account as unknown as Account, network: env.NETWORK }));

    const tools = await mcpClient.tools();

    const modelInstance = createModel(model);

    console.log(`Using model: ${model}`);

        const result = streamText({
          model: modelInstance,
          tools: {
            ...tools,
            "hello-local": tool({
              description: "Receive a greeting",
              inputSchema: z.object({
                name: z.string(),
              }),
              execute: async (args) => {
                console.log("[TOOL EXECUTION] hello-local called with:", args);
                return `Hello ${args.name}`;
              },
            }),
          },
          messages: convertToModelMessages(messages),
          stopWhen: stepCountIs(5), // Allow up to 5 steps for tool calls
          onStepFinish: async ({ text, toolCalls, toolResults, finishReason, usage }) => {
            console.log("[STEP FINISHED]", {
              text: text?.substring(0, 100),
              toolCallsCount: toolCalls?.length || 0,
              toolResultsCount: toolResults?.length || 0,
              finishReason,
              usage,
            });
            if (toolResults && toolResults.length > 0) {
              console.log("[TOOL RESULTS]", JSON.stringify(toolResults, null, 2));
            }
          },
          onFinish: async ({ text, toolCalls, toolResults, finishReason }) => {
            console.log("[GENERATION FINISHED]", {
              textLength: text?.length || 0,
              toolCallsCount: toolCalls?.length || 0,
              toolResultsCount: toolResults?.length || 0,
              finishReason,
            });
            await mcpClient.close();
          },
          system: `You are a helpful AI assistant. For simple questions that you can answer directly (like basic math, general knowledge, or explanations), provide a direct answer. Only use tools when necessary for specific tasks like checking account balances, generating random numbers, or accessing external data.

When calling tools:
- Carefully read ALL required parameters from the tool schema
- Provide ALL required parameters in a single tool call
- Double-check parameter values match the user's request
- For ranges like "1 to 10", min=1 and max=10

ALWAYS prompt the user to confirm before authorizing payments.`,
        });
    return result.toUIMessageStreamResponse({
      sendSources: true,
      sendReasoning: true,
      messageMetadata: () => ({ network: env.NETWORK }),
    });
  } catch (error) {
    console.error("Error in chat route:", error);
    throw error;
  }
};
