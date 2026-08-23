import {
    Activity,
    CalendarCheck,
    Stethoscope,
    Users,
} from "lucide-react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { getDashboardStats } from "@/lib/actions/dashboard-actions";

const statCards = [
    {
        key: "activePatients" as const,
        label: "Active Patients",
        icon: Users,
        accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
        key: "activeDoctors" as const,
        label: "Active Doctors",
        icon: Stethoscope,
        accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
        key: "activeAppointments" as const,
        label: "Active Appointments",
        icon: Activity,
        accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
        key: "todayAppointments" as const,
        label: "Today's Appointments",
        icon: CalendarCheck,
        accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
];

export default async function DashboardHome() {
    const stats = await getDashboardStats();

    const weeklyMax = Math.max(1, ...stats.weeklyReport.map((day) => day.total));
    const monthlyMax = Math.max(1, ...stats.monthlyReport.map((month) => month.total));

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {statCards.map(({ key, label, icon: Icon, accent }) => (
                    <Card key={key}>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardDescription>{label}</CardDescription>
                                <div className={`rounded-full p-2 ${accent}`}>
                                    <Icon className="size-4" />
                                </div>
                            </div>
                            <CardTitle className="text-3xl">{stats[key]}</CardTitle>
                        </CardHeader>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Weekly Report</CardTitle>
                        <CardDescription>Appointments over the last 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-48 items-end justify-between gap-2">
                            {stats.weeklyReport.map((day) => (
                                <div
                                    key={day.date}
                                    className="flex flex-1 flex-col items-center gap-2"
                                >
                                    <div className="flex h-36 w-full items-end justify-center gap-1">
                                        <div
                                            className="w-full max-w-6 rounded-t-md bg-primary/20"
                                            style={{
                                                height: `${(day.total / weeklyMax) * 100}%`,
                                            }}
                                            title={`${day.total} total`}
                                        />
                                        <div
                                            className="w-full max-w-6 rounded-t-md bg-primary"
                                            style={{
                                                height: `${(day.completed / weeklyMax) * 100}%`,
                                            }}
                                            title={`${day.completed} completed`}
                                        />
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {day.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <span className="size-2.5 rounded-full bg-primary/20" /> Total
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="size-2.5 rounded-full bg-primary" /> Completed
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Report</CardTitle>
                        <CardDescription>Appointments over the last 6 months</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-48 items-end justify-between gap-2">
                            {stats.monthlyReport.map((month) => (
                                <div
                                    key={month.month}
                                    className="flex flex-1 flex-col items-center gap-2"
                                >
                                    <div className="flex h-36 w-full items-end justify-center gap-1">
                                        <div
                                            className="w-full max-w-6 rounded-t-md bg-primary/20"
                                            style={{
                                                height: `${(month.total / monthlyMax) * 100}%`,
                                            }}
                                            title={`${month.total} total`}
                                        />
                                        <div
                                            className="w-full max-w-6 rounded-t-md bg-primary"
                                            style={{
                                                height: `${(month.completed / monthlyMax) * 100}%`,
                                            }}
                                            title={`${month.completed} completed`}
                                        />
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {month.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <span className="size-2.5 rounded-full bg-primary/20" /> Total
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="size-2.5 rounded-full bg-primary" /> Completed
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}