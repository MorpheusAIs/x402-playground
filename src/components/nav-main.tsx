"use client"

import { useState } from "react"
import {
  MessageSquarePlus,
  History,
  ChevronDown,
  ChevronRight,
  Trash2,
} from "lucide-react"
import { useRouter, usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useConversationHistory } from "@/hooks/use-conversation-history"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { deleteConversation } from "@/lib/conversation-history"

interface NavMainProps {
  onNewConversation?: () => void
  currentConversationId?: string | null
}

export function NavMain({
  onNewConversation,
  currentConversationId,
}: NavMainProps) {
  const { conversations } = useConversationHistory()
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  const handleNewConversation = () => {
    // Navigate to home page for new conversation
    router.push("/")
    // Dispatch event for the home page to handle
    if (pathname === "/") {
      onNewConversation?.()
    } else {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("newConversation"))
      }, 100)
    }
  }

  const handleDeleteConversation = (
    e: React.MouseEvent,
    conversationId: string
  ) => {
    e.stopPropagation()
    deleteConversation(conversationId)
    
    // If we deleted the current conversation, navigate to home
    if (currentConversationId === conversationId || pathname.includes(conversationId)) {
      router.push("/")
    }
  }

  const handleSelectConversation = (conversationId: string) => {
    // Navigate to the conversation's dynamic URL
    router.push(`/conversation/${conversationId}`)
  }

  const hasHistory = conversations.length > 0

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        {/* New Conversation Button */}
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
            <SidebarMenuButton
              tooltip="New Conversation"
              className="bg-primary text-primary-foreground cursor-pointer hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground min-w-8 duration-200 ease-linear"
              onClick={handleNewConversation}
            >
              <MessageSquarePlus />
              <span>New Conversation</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* History Section */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={hasHistory ? "Toggle History" : "No history yet"}
              onClick={() => hasHistory && setIsHistoryExpanded(!isHistoryExpanded)}
              disabled={!hasHistory}
              className="cursor-pointer"
            >
              <History />
              <span>History</span>
              {hasHistory && (
                isHistoryExpanded ? (
                  <ChevronDown className="ml-auto h-4 w-4" />
                ) : (
                  <ChevronRight className="ml-auto h-4 w-4" />
                )
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Expandable History List */}
        {isHistoryExpanded && hasHistory && (
          <div className="pl-2">
            <ScrollArea className="h-[300px]">
              <div className="flex flex-col gap-1">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={cn(
                      "group flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors min-w-0",
                      currentConversationId === conversation.id &&
                        "bg-accent text-accent-foreground"
                    )}
                    onClick={() => handleSelectConversation(conversation.id)}
                  >
                    <span className="flex-1 truncate text-xs min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
                      {conversation.title}
                    </span>
                    <button
                      onClick={(e) => handleDeleteConversation(e, conversation.id)}
                      className="flex-shrink-0 opacity-30 group-hover:opacity-100 hover:text-destructive transition-all duration-200 p-1 rounded hover:bg-destructive/10 text-muted-foreground ml-auto"
                      title="Delete conversation"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
