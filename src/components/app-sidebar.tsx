"use client"

import * as React from "react"
import {
  Database,
  Wrench,
  History,
  ExternalLink,
} from "lucide-react"
import Link from "next/link"

import { NavMain } from "@/components/nav-main"
import { NavTools } from "@/components/nav-tools"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const data = {
  user: {
    name: "User",
    email: "user@example.com",
    avatar: "/avatars/user.jpg",
  },
  tools: [
    {
      name: "Paid Tools Playground",
      url: "/playground",
      icon: Wrench,
    },
    {
      name: "MCP Servers",
      url: "https://morpheus-registry.vercel.app/",
      icon: ExternalLink,
      external: true,
    },
  ],
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  onNewConversation?: () => void
  onSelectConversation?: (conversationId: string) => void
  currentConversationId?: string | null
}

export function AppSidebar({
  onNewConversation,
  onSelectConversation,
  currentConversationId,
  ...props
}: AppSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/">
                <img src="/logo-black.png" alt="Logo" className="!size-7" />
                <span className="text-base font-semibold">x402 Playground</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="flex flex-col">
        <NavMain
          onNewConversation={onNewConversation}
          onSelectConversation={onSelectConversation}
          currentConversationId={currentConversationId}
        />
        <div className="mt-auto">
          <NavTools items={data.tools} />
        </div>
      </SidebarContent>
      <SidebarFooter>
        {/* <NavUser user={data.user} /> */}
      </SidebarFooter>
    </Sidebar>
  )
}
