"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { useConversation } from "@/contexts/conversation-context";
import { usePathname } from "next/navigation";

export function ClientSidebar() {
  const { currentConversationId, startNewConversation } = useConversation();
  const pathname = usePathname();

  // Extract conversation ID from pathname if we're on a conversation page
  const pathConversationId = pathname.startsWith("/conversation/") 
    ? pathname.split("/conversation/")[1] 
    : null;

  // Use path-based ID if available, otherwise use context ID
  const activeConversationId = pathConversationId || currentConversationId;

  const handleNewConversation = () => {
    startNewConversation();
    // Dispatch custom event for home page to listen to if we're already there
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("newConversation"));
    }
  };

  return (
    <AppSidebar
      variant="inset"
      onNewConversation={handleNewConversation}
      currentConversationId={activeConversationId}
    />
  );
}

