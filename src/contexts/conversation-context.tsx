"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import type { UIMessage } from "@ai-sdk/react";
import {
  saveConversation,
  updateConversation,
  getConversation,
  type ConversationMessage,
} from "@/lib/conversation-history";

interface ConversationContextType {
  currentConversationId: string | null;
  startNewConversation: () => void;
  loadConversation: (conversationId: string) => ConversationMessage[] | null;
  saveCurrentConversation: (messages: UIMessage[]) => void;
  setCurrentConversationId: (id: string | null) => void;
}

const ConversationContext = createContext<ConversationContextType | undefined>(
  undefined
);

export function ConversationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentConversationId, setCurrentConversationId] = useState<
    string | null
  >(null);

  const startNewConversation = useCallback(() => {
    setCurrentConversationId(null);
  }, []);

  const loadConversation = useCallback(
    (conversationId: string): ConversationMessage[] | null => {
      const conversation = getConversation(conversationId);
      if (conversation) {
        setCurrentConversationId(conversationId);
        return conversation.messages;
      }
      return null;
    },
    []
  );

  const saveCurrentConversation = useCallback(
    (messages: UIMessage[]) => {
      // Convert AI SDK messages to our conversation format
      const conversationMessages: ConversationMessage[] = messages.map(
        (msg) => ({
          role: msg.role as "user" | "assistant" | "system",
          content:
            msg.parts
              ?.filter((p: any) => p.type === "text")
              .map((p: any) => ("text" in p ? p.text : ""))
              .join("\n") || "",
          timestamp: Date.now(),
        })
      );

      // Only save if there are actual messages
      if (conversationMessages.length === 0) return;

      if (currentConversationId) {
        updateConversation(currentConversationId, conversationMessages);
      } else {
        const newId = saveConversation(conversationMessages);
        setCurrentConversationId(newId);
      }
    },
    [currentConversationId]
  );

  return (
    <ConversationContext.Provider
      value={{
        currentConversationId,
        startNewConversation,
        loadConversation,
        saveCurrentConversation,
        setCurrentConversationId,
      }}
    >
      {children}
    </ConversationContext.Provider>
  );
}

export function useConversation() {
  const context = useContext(ConversationContext);
  if (context === undefined) {
    throw new Error(
      "useConversation must be used within a ConversationProvider"
    );
  }
  return context;
}

