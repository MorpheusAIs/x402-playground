"use client"

import * as React from "react"
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Settings,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

const referenceLinks = [
  {
    title: "Morpheus API Gateway",
    url: "https://morpheus.mintlify.app/",
  },
  {
    title: "x402",
    url: "https://x402.gitbook.io/x402",
  },
  {
    title: "AI SDK",
    url: "https://ai-sdk.dev/docs/introduction",
  },
  {
    title: "AI SDK Tools",
    url: "https://ai-sdk-tools.dev/",
  },
  {
    title: "Effect TS",
    url: "https://effect.website/docs",
  },
  {
    title: "Coinbase Developer Platform",
    url: "https://portal.cdp.coinbase.com/",
  },
]

export function NavTools({
  items,
}: {
  items: {
    name: string
    url: string
    icon: LucideIcon
    external?: boolean
  }[]
}) {
  const { isMobile } = useSidebar()

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarMenu>
        {/* Settings Link */}
        <SidebarMenuItem>
          <SidebarMenuButton asChild className="cursor-pointer">
            <Link href="/settings">
              <Settings />
              <span>Settings</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      
      <SidebarGroupLabel className="text-xs font-semibold mt-4">Tools</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton asChild>
              <a href={item.url} target={item.external ? "_blank" : undefined} rel={item.external ? "noopener noreferrer" : undefined}>
                <item.icon />
                <span>{item.name}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
        <Collapsible
          defaultOpen={false}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton className="cursor-pointer">
                <BookOpen />
                <span>Reference docs</span>
                <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:-rotate-180" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {referenceLinks.map((link) => (
                  <SidebarMenuSubItem key={link.url}>
                    <SidebarMenuSubButton asChild>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{link.title}</span>
                      </a>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    </SidebarGroup>
  )
}
