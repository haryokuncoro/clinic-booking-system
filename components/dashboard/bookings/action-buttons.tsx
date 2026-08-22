"use client"

import * as React from "react"
import {
  ClipboardCheckIcon,
  MailCheckIcon,
  MoreHorizontalIcon,
  CircleXIcon,
  EyeOffIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ButtonGroupDemo({ handleCheckIn, handleCancel, handleComplete, handleNoShow }: { handleCheckIn: () => void, handleCancel: () => void, handleComplete: () => void, handleNoShow: () => void }) {

  return (
    <ButtonGroup>
      
      
      <ButtonGroup>
        <Button variant="outline">Action</Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="More Options">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={handleCheckIn}>
                <MailCheckIcon />
                Check In
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCancel}>
                <CircleXIcon />
                Cancel
              </DropdownMenuItem>
               <DropdownMenuItem onClick={handleNoShow}>
                <EyeOffIcon />
                No-show
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={handleComplete}>
                <ClipboardCheckIcon />
                Complete
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
    </ButtonGroup>
  )
}
