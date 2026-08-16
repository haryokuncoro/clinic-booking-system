import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import ClinicForm from "./form"

export function AddClinic() {
  return (
    <Dialog>
     
        <DialogTrigger asChild>
          <Button>Add Clinic</Button>
        </DialogTrigger>
        <DialogContent className="w-full sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Clinic</DialogTitle>
            <DialogDescription>
              Fill out the form to add a new clinic. Click save when you&apos;re
              done.
            </DialogDescription>
          </DialogHeader>
          <ClinicForm />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      
    </Dialog>
  )
}
