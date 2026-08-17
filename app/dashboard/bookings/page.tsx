import { AppSidebar } from "@/components/dashboard/app-sidebar"
import BookingsHome from "@/components/dashboard/bookings/home"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { getScheduleFormData } from "@/lib/actions/schedule-actions"
import { getBookingFormData, getBookings } from "@/lib/actions/booking-actions"

export default async function BookingsPage() {
  const [bookingData, formData, bookingFormData] = await Promise.all([
    getBookings({ page: 1, pageSize: 20 }),
    getScheduleFormData(),
    getBookingFormData(),
  ]);
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">
                    Manage
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Bookings</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <BookingsHome
            bookings={bookingData.data}
            pagination={bookingData.pagination}
            formData={formData}
            bookingFormData={bookingFormData}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
