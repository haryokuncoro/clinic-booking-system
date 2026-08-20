"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {SelectClinic} from "@/db/schema";
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import {createClinic, updateClinic, deleteClinic } from "@/lib/actions/clinic-actions"
import { clinicSchema } from "@/lib/validations/clinic-validations";
import { useState } from "react"

type ClinicsHomeProps = {
  clinics: SelectClinic[];
};

export default function ClinicsHome({ clinics }: ClinicsHomeProps) {
  const [open, setOpen] = useState(false);
  const emptyClinic = { id: "", name: "", address: "", phone: "" };
  const [defaultValue, setDefaultValue] = useState(emptyClinic);
  function handleSubmit(e : React.FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const formData = Object.fromEntries(new FormData(e.currentTarget).entries());
      const result = clinicSchema.safeParse(formData);
      if (!result.success) {
        const errorMessages = result.error.issues.map(issue => issue.message).join(", ");
        toast.error(errorMessages);
        return;
      }
      try {
        if (defaultValue.id) {
          updateClinic(defaultValue.id, result.data);
          toast.success("Clinic information updated successfully!");
        } else {
          createClinic(result.data);
          toast.success("Clinic information saved successfully!");
        }
        setOpen(false);
      } catch (error) {
        toast.error("An unexpected error occurred.");
        console.error(error);
      }
  }

  function handleDelete(id: string) {
    return () => {
      if (confirm("Are you sure you want to delete this clinic?")) {
        try {
        deleteClinic(id);
        toast.success("Clinic deleted successfully!");
        } catch (error) {
          toast.error("Failed to delete clinic.");
          console.error(error);
        }
      }
    };
  }

  function handleEdit(clinic: SelectClinic) {
    return () => {
      setDefaultValue({ id: clinic.id, name: clinic.name, address: clinic.address, phone: clinic.phone });
      setOpen(true);
    };
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen} >
        <DialogTrigger onClick={() => setDefaultValue(emptyClinic)}  asChild>
          <Button variant="outline">Open Dialog</Button>
        </DialogTrigger>
        <DialogContent className="w-full">
          <form id="clinic-form-abc" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogDescription>
              Add or Update Clinic Information
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <Label htmlFor="name-1">Name</Label>
              <Input id="name-1" value={defaultValue.name} onChange={(e) => setDefaultValue({ ...defaultValue, name: e.target.value })} type="text" name="name"  />
            </Field>
            <Field>
              <Label htmlFor="phone-1">Phone</Label>
              <Input id="phone-1" value={defaultValue.phone} onChange={(e) => setDefaultValue({ ...defaultValue, phone: e.target.value })} type="text" name="phone"  />
            </Field>
            <Field>
              <Label htmlFor="address-1">Address</Label>
              <Textarea id="address-1" value={defaultValue.address} onChange={(e) => setDefaultValue({ ...defaultValue, address: e.target.value })} name="address"  />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" form="clinic-form-abc">Save changes</Button>
          </DialogFooter>
          </form>
        </DialogContent>
    </Dialog>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {clinics.map((clinic) => (
          <TableRow key={clinic.id}>
            <TableCell className="font-medium">{clinic.name}</TableCell>
            <TableCell>{clinic.address}</TableCell>
            <TableCell>{clinic.phone}</TableCell>
            <TableCell className="text-right">
              <Button onClick={handleEdit(clinic)} variant="ghost" size="sm">
                Edit
              </Button>
              <Button onClick={handleDelete(clinic.id)}  variant="ghost" size="sm">
                Delete
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </>
  )
}
