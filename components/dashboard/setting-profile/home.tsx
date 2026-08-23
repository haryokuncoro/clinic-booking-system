"use client"

import { useState } from "react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import z from "zod"
import { authClient } from "@/lib/auth-client"
import { updateProfile } from "@/lib/actions/auth"

const profileSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    currentPassword: z.string().optional(),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
}).superRefine((data, context) => {
    if (!data.password) {
        return;
    }

    if (!data.currentPassword) {
        context.addIssue({
            code: "custom",
            path: ["currentPassword"],
            message: "Current password is required",
        });
    }

    if (data.password.length < 6) {
        context.addIssue({
            code: "custom",
            path: ["password"],
            message: "Password must be at least 6 characters",
        });
    }

    if (data.password !== data.confirmPassword) {
        context.addIssue({
            code: "custom",
            path: ["confirmPassword"],
            message: "Passwords do not match",
        });
    }
});

export default function ProfileHomePage() {
    const { data: session, isPending } = authClient.useSession()
    const [isSubmitting, setIsSubmitting] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const data = Object.fromEntries(formData.entries());
        const result = profileSchema.safeParse(data);
        if (!result.success) {
            const errorMessages = result.error.issues.map(issue => issue.message).join(", ");
            toast.error(errorMessages);
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await updateProfile(
                result.data.name,
                result.data.email,
                result.data.password,
                result.data.currentPassword,
            );

            if (response.success) {
                toast.success(response.message);
            } else {
                toast.error(response.message);
            }
        } catch(error) {
            toast.error(`An unexpected error occurred. Please try again. error: ${error}`);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
            <form id="profile-form" className="space-y-4" onSubmit={(e) => handleSubmit(e)}>
                <div className="mb-4">
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                        Name
                    </label>
                    <Input type="text" id="name" name="name" placeholder="Enter your name" defaultValue={session?.user.name ?? ""} disabled={isPending || isSubmitting} />
                </div>
                <div className="mb-4">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                        Email
                    </label>
                    <Input type="email" id="email" name="email" placeholder="Enter your email" defaultValue={session?.user.email ?? ""} disabled={isPending || isSubmitting} />
                </div>
                <div className="mb-4">
                    <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
                        Current Password
                    </label>
                    <Input type="password" id="currentPassword" name="currentPassword" placeholder="Enter your current password" disabled={isPending || isSubmitting} />
                </div>
                <div className="mb-4">
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                        New Password
                    </label>
                    <Input type="password" id="password" name="password" placeholder="Enter your password" disabled={isPending || isSubmitting} />
                </div>
                <div className="mb-4">
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                        Confirm Password
                    </label>
                    <Input type="password" id="confirmPassword" name="confirmPassword" placeholder="Confirm your password" disabled={isPending || isSubmitting} />
                </div>
                <Button type="submit" disabled={isPending || isSubmitting}>
                    {isSubmitting ? "Updating..." : "Update"}
                </Button>
            </form>
        </div>
    )
}
