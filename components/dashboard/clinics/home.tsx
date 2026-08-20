"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Dialog, DialogTrigger, DialogContent, DialogFooter, DialogClose } from "@/components/ui/dialog"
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
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationEllipsis, PaginationNext } from "@/components/ui/pagination"

type ClinicsHomeProps = {
  clinics: SelectClinic[];
};

export default function ClinicsHome({ clinics }: ClinicsHomeProps) {
  const [open, setOpen] = useState(false);
  const emptyClinic = { id: "", name: "", address: "", phone: ""  };
  const [defaultValue, setDefaultValue] = useState(emptyClinic);
  async function handleSubmit(e : React.FormEvent<HTMLFormElement>) {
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
          await updateClinic(defaultValue.id, result.data);
          toast.success("Clinic information updated successfully!");
        } else {
          await createClinic(result.data);
          toast.success("Clinic information saved successfully!");
        }
        setOpen(false);
      } catch (error) {
        toast.error("An unexpected error occurred.");
        console.error(error);
      }
  }

  function handleDelete(id: string) {
    return async () => {
      if (confirm("Are you sure you want to delete this clinic?")) {
        try {
          await deleteClinic(id);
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
      setDefaultValue({ id: clinic.id, name: clinic.name, address: clinic.address, phone: clinic.phone || "" });
      setOpen(true);
    };
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen} >
        <div className="flex justify-end">
           <DialogTrigger onClick={() => setDefaultValue(emptyClinic)}  asChild>
          <Button variant="outline">Add Clinic</Button>
        </DialogTrigger>
        </div>
       
        <DialogContent className="w-full">
          <form id="clinic-form-abc" onSubmit={handleSubmit}>
          <br />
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
          <hr className="my-4 border-t border-gray-200" />
           <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" form="clinic-form-abc">Save changes</Button>
          </DialogFooter>
          </form>
        </DialogContent>
       
    </Dialog>

    <form id="search-form">
      <div className="flex items-center space-x-2 mb-6">
      <Input id="search" type="text" name="search" placeholder="Search clinics Name or Location..." />
      <Button type="submit" form="search-form">Search</Button>
      </div>
    </form>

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
              <Button onClick={handleDelete(clinic.id)}  variant="destructive" size="sm">
                Delete
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    <Pagination>
  <PaginationContent>
    <PaginationItem>
      <PaginationPrevious href="#" />
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#">1</PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#" isActive>
        2
      </PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#">3</PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationEllipsis />
    </PaginationItem>
    <PaginationItem>
      <PaginationNext href="#" />
    </PaginationItem>
  </PaginationContent>
</Pagination> 
    </>
  )
}
