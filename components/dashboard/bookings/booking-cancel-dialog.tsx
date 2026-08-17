"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Booking = {
    id: string;
    bookingCode: string;
};

type Props = {
    booking: Booking | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (reason: string) => Promise<void>;
};

export function BookingCancelDialog({
    booking,
    open,
    onOpenChange,
    onConfirm,
}: Props) {
    const [reason, setReason] = useState("");
    const [isCancelling, setIsCancelling] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsCancelling(true);

        try {
            await onConfirm(reason.trim());
            setReason("");
        } finally {
            setIsCancelling(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cancel booking {booking?.bookingCode}</DialogTitle>
                </DialogHeader>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="space-y-2">
                        <Label htmlFor="cancellation-reason">Cancellation reason</Label>
                        <Textarea
                            id="cancellation-reason"
                            required
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            placeholder="Enter the reason for cancelling this booking"
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isCancelling}
                        >
                            Keep booking
                        </Button>
                        <Button type="submit" variant="destructive" disabled={isCancelling || !reason.trim()}>
                            {isCancelling ? "Cancelling..." : "Cancel booking"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
