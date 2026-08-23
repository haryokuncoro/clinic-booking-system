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
import { TerminalSquareIcon, Settings2Icon, UserIcon, HomeIcon, ActivityIcon } from "lucide-react"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"

const data = {
  user: { name: "John Doe", email: "john.doe@example.com", avatar: "" },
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
    const { data: session, isPending } = authClient.useSession()
    if(!isPending) {
        data.user = {
            name: session!.user!.name,
            email: session!.user!.email!,
            avatar: ""
        }
    }

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard" className="flex items-center gap-2">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <ActivityIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">Clinic System</span>
                  <span className="truncate text-xs">Enterprise</span>
                </div>
              </Link>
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
