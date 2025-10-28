"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { useConversation } from "@/contexts/conversation-context";

export function ClientSidebar() {
  const { currentConversationId, startNewConversation, loadConversation } =
    useConversation();

  const handleNewConversation = () => {
    startNewConversation();
    // Dispatch custom event for page to listen to
    window.dispatchEvent(new CustomEvent("newConversation"));
  };

  const handleSelectConversation = (conversationId: string) => {
    const messages = loadConversation(conversationId);
    if (messages) {
      // Dispatch custom event with conversation data
      window.dispatchEvent(
        new CustomEvent("loadConversation", {
          detail: { conversationId, messages },
        })
      );
    }
  };

  return (
    <AppSidebar
      variant="inset"
      onNewConversation={handleNewConversation}
      onSelectConversation={handleSelectConversation}
      currentConversationId={currentConversationId}
    />
  );
}

