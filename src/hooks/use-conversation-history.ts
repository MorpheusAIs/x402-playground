"use client";

import { useState, useEffect } from "react";
import {
  getConversations,
  CONVERSATIONS_CHANGED_EVENT,
  type Conversation,
} from "@/lib/conversation-history";

/**
 * Hook to manage conversation history
 */
export function useConversationHistory() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshConversations = () => {
    const loaded = getConversations();
    setConversations(loaded);
    setIsLoaded(true);
  };

  useEffect(() => {
    refreshConversations();

    // Listen for storage events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "x402-conversation-history") {
        refreshConversations();
      }
    };

    // Listen for custom events from same window/tab
    const handleConversationsChanged = () => {
      refreshConversations();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(CONVERSATIONS_CHANGED_EVENT, handleConversationsChanged);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(CONVERSATIONS_CHANGED_EVENT, handleConversationsChanged);
    };
  }, []);

  return {
    conversations,
    isLoaded,
    refreshConversations,
  };
}

