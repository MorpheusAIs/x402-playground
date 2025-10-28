"use client";

import { useState, useEffect } from "react";
import {
  getConversations,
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

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return {
    conversations,
    isLoaded,
    refreshConversations,
  };
}

