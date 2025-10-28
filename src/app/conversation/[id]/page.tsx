"use client";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { SiteHeader } from "@/components/site-header";
import {
  PromptInput,
  PromptInputButton,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { useState, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { Response } from "@/components/ai-elements/response";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { Loader } from "@/components/ai-elements/loader";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { useConversation } from "@/contexts/conversation-context";
import { getConversation } from "@/lib/conversation-history";
import { useSettings } from "@/hooks/use-settings";
import { useParams, useRouter } from "next/navigation";

const suggestions = {
  "Use a paid tool": "Generate a random number between 1 and 10.",
  "What's my account balance?": "Check your account balance.",
  "Use an unpaid remotetool":
    "Please greet the user with 'hello-remote' by the name: 'user'",
  "Use an unpaid local tool":
    "Please greet the user with 'hello-local' by the name: 'user'",
};

export default function ConversationPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.id as string;
  const [input, setInput] = useState("");
  const { availableModels } = useSettings();
  const [model, setModel] = useState<string>(availableModels[0]?.value || "gpt-5-nano");
  const { messages, sendMessage, status, setMessages } = useChat({
    onError: (error) => console.error(error),
  });
  const { saveCurrentConversation, setCurrentConversationId } = useConversation();

  // Update model if availableModels change and current model is not available
  useEffect(() => {
    if (availableModels.length > 0 && !availableModels.find(m => m.value === model)) {
      setModel(availableModels[0].value);
    }
  }, [availableModels, model]);

  // Load conversation on mount
  useEffect(() => {
    const conversation = getConversation(conversationId);
    if (conversation) {
      // Convert conversation messages to AI SDK format
      const aiMessages = conversation.messages.map((msg) => ({
        id: `${msg.timestamp}`,
        role: msg.role,
        parts: [{ type: "text" as const, text: msg.content }],
      }));
      setMessages(aiMessages as any);
      setCurrentConversationId(conversationId);
    } else {
      // Conversation not found, redirect to home
      router.push("/");
    }
  }, [conversationId, setMessages, setCurrentConversationId, router]);

  // Save conversation whenever messages change
  useEffect(() => {
    if (messages.length > 0 && status !== "streaming") {
      saveCurrentConversation(messages);
    }
  }, [messages, status, saveCurrentConversation]);

  // Listen for new conversation event
  useEffect(() => {
    const handleNewConversation = () => {
      router.push("/");
    };

    window.addEventListener("newConversation", handleNewConversation);
    return () => {
      window.removeEventListener("newConversation", handleNewConversation);
    };
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage(
        { text: input },
        {
          body: {
            model: model,
          },
        }
      );
      setInput("");
    }
  };

  const handleSuggestionClick = (suggestion: keyof typeof suggestions) => {
    sendMessage(
      { text: suggestions[suggestion] },
      {
        body: {
          model: model,
        },
      }
    );
  };

  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col p-4">
        <div className="relative h-full p-6 max-w-4xl mx-auto w-full">
          {/* Chat conversation area */}
          <div className="h-[calc(100vh-var(--header-height)-16rem)] overflow-hidden">
            <Conversation className="h-full">
              <ConversationContent>
                {messages.map((message, index) => (
                  <Message from={message.role} key={`${message.id}-${index}`}>
                    <MessageContent>
                      {message.parts.map((part, i) => {
                        if (part.type === "text") {
                          return (
                            <Response key={`${message.id}-${i}`}>
                              {part.text}
                            </Response>
                          );
                        } else if (part.type === "reasoning") {
                          return (
                            <Reasoning
                              key={`${message.id}-${i}`}
                              className="w-full"
                              isStreaming={status === "streaming"}
                            >
                              <ReasoningTrigger />
                              <ReasoningContent>{part.text}</ReasoningContent>
                            </Reasoning>
                          );
                        } else if (
                          part.type === "dynamic-tool" ||
                          part.type.startsWith("tool-")
                        ) {
                          return (
                            <Tool defaultOpen={true} key={`${message.id}-${i}`}>
                              {/* @ts-expect-error */}
                              <ToolHeader part={part} />
                              <ToolContent>
                                {/* @ts-expect-error */}
                                <ToolInput input={part.input} />
                                <ToolOutput
                                  // @ts-expect-error
                                  part={part}
                                  // @ts-expect-error
                                  network={message.metadata?.network}
                                />
                              </ToolContent>
                            </Tool>
                          );
                        } else {
                          return null;
                        }
                      })}
                    </MessageContent>
                  </Message>
                ))}
                {status === "submitted" && <Loader />}
                {status === "error" && <div>Something went wrong</div>}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
          </div>

          {/* Fixed bottom area for suggestions and input */}
          <div className="mt-auto border-t pt-4 pb-6 bg-background">
            <div className="max-w-4xl mx-auto px-6">
              <Suggestions className="justify-center mb-4">
                {Object.keys(suggestions).map((suggestion) => (
                  <Suggestion
                    key={suggestion}
                    suggestion={suggestion}
                    onClick={() =>
                      handleSuggestionClick(suggestion as keyof typeof suggestions)
                    }
                    variant="outline"
                    size="sm"
                  />
                ))}
              </Suggestions>

              <PromptInput onSubmit={handleSubmit}>
                <PromptInputTextarea
                  onChange={(e) => setInput(e.target.value)}
                  value={input}
                  ref={(ref) => {
                    if (ref) {
                      ref.focus();
                    }
                  }}
                />
                <PromptInputToolbar>
                  <PromptInputTools>
                    <PromptInputModelSelect
                      onValueChange={(value) => {
                        setModel(value);
                      }}
                      value={model}
                    >
                      <PromptInputModelSelectTrigger>
                        <PromptInputModelSelectValue />
                      </PromptInputModelSelectTrigger>
                      <PromptInputModelSelectContent>
                        {availableModels.map((modelOption) => (
                          <PromptInputModelSelectItem
                            key={modelOption.value}
                            value={modelOption.value}
                          >
                            {modelOption.name}
                          </PromptInputModelSelectItem>
                        ))}
                      </PromptInputModelSelectContent>
                    </PromptInputModelSelect>
                  </PromptInputTools>
                  <PromptInputSubmit disabled={!input} status={status} />
                </PromptInputToolbar>
              </PromptInput>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

