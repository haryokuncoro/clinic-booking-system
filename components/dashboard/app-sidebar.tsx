"use client"

import * as React from "react"

import { NavMain } from "@/components/dashboard/nav-main"
import { NavUser } from "@/components/dashboard/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { TerminalSquareIcon, Settings2Icon, TerminalIcon, UserIcon, HomeIcon } from "lucide-react"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Booking",
      url: "#",
      icon: (
        <TerminalSquareIcon
        />
      ),
      isActive: true,
      items: [
        {
          title: "Manage Bookings",
          url: "/dashboard/bookings",
        },
        {
          title: "Schedules",
          url: "/dashboard/schedules",
        },
         {
          title: "Slots",
          url: "/dashboard/slots",
        },
      ],
    },
    {
      title: "Clinics",
      url: "#",
      icon: (
        <HomeIcon
        />
      ),
      isActive: true,
      items: [
        {
          title: "Manage Clinics",
          url: "/dashboard/clinics",
        }
        
      ],
    },
    {
      title: "Doctors",
      url: "#",
      icon: (
        <UserIcon
        />
      ),
      isActive: true,
      items: [
        {
          title: "Manage Doctors",
          url: "/dashboard/doctors",
        }
        
      ],
    },
    {
      title: "Patients",
      url: "#",
      icon: (
        <UserIcon
        />
      ),
      isActive: true,
      items: [
        {
          title: "Manage Patients",
          url: "/dashboard/patients",
        },
        
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: (
        <Settings2Icon
        />
      ),
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Update Profile",
          url: "#",
        }
      ],
    },
  ]
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="#">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <TerminalIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">Acme Inc</span>
                  <span className="truncate text-xs">Enterprise</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
