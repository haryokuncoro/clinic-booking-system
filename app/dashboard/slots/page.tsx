import { AppSidebar } from "@/components/dashboard/app-sidebar"
import SlotsHome from "@/components/dashboard/slots/home"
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
import { getSlotsByDateRange } from "@/lib/actions/slot-actions"

export default async function SlotsPage() {
    const startDate = new Date().toISOString().slice(0, 10);
    const end = new Date(`${startDate}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 30);
    const endDate = end.toISOString().slice(0, 10);

    const [slotData, formData] = await Promise.all([
        getSlotsByDateRange({ startDate, endDate }),
        getScheduleFormData(),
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
                                    <BreadcrumbPage>Slots</BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <SlotsHome slots={slotData.slots} total={slotData.total} formData={formData} initialStartDate={startDate} initialEndDate={endDate} />
                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
