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
import { toast } from "sonner"
import {createPatient, updatePatient, deactivatePatient, activatePatient } from "@/lib/actions/patient-actions"
import { patientSchema } from "@/lib/validations/patient-validations";
import { useState } from "react"

type Patient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
};

type PatientsHomeProps = {
  patients: Patient[];
};

export default function PatientsHome({ patients }: PatientsHomeProps) {
  const [open, setOpen] = useState(false);
  const emptyPatient = { id: "", name: "", email: "", phone: ""  };
  const [defaultValue, setDefaultValue] = useState(emptyPatient);
  async function handleSubmit(e : React.FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const formData = Object.fromEntries(new FormData(e.currentTarget).entries());
      const result = patientSchema.safeParse(formData);
      if (!result.success) {
        const errorMessages = result.error.issues.map(issue => issue.message).join(", ");
        toast.error(errorMessages);
        return;
      }
      try {
        if (defaultValue.id) {
          await updatePatient(defaultValue.id, result.data);
          toast.success("Patient information updated successfully!");
        } else {
          await createPatient(result.data);
          toast.success("Patient information saved successfully!");
        }
        setOpen(false);
      } catch (error) {
        toast.error("An unexpected error occurred.");
        console.error(error);
      }
  }

  function handleDeactivate(id: string) {
    return async () => {
      if (confirm("Are you sure you want to deactivate this patient?")) {
        try {
          await deactivatePatient(id);
          toast.success("Patient deactivated successfully!");
        } catch (error) {
          toast.error("Failed to deactivate patient.");
          console.error(error);
        }
      }
    };
  }

  function handleActivate(id: string) {
    return async () => {
      if (confirm("Are you sure you want to activate this patient?")) {
        try {
          await activatePatient(id);
          toast.success("Patient activated successfully!");
        } catch (error) {
          toast.error("Failed to activate patient.");
          console.error(error);
        }
      }
    };
  }

  function handleEdit(patient: Patient) {
    return () => {
      setDefaultValue({ id: patient.id, name: patient.name, email: patient.email, phone: patient.phone || "" });
      setOpen(true);
    };
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen} >
        <DialogTrigger onClick={() => setDefaultValue(emptyPatient)}  asChild>
          <Button variant="outline">Add Patient</Button>
        </DialogTrigger>
        <DialogContent className="w-full">
          <form id="patient-form" onSubmit={handleSubmit}>
          <br />
          <FieldGroup>
              <Field>
                <Label htmlFor="name-1">Name</Label>
                <Input id="name-1" value={defaultValue.name} onChange={(e) => setDefaultValue({ ...defaultValue, name: e.target.value })} type="text" name="name"  />
              </Field>
            <Field>
            <Field>
              <Label htmlFor="email-1">Email</Label>
              <Input id="email-1" value={defaultValue.email} onChange={(e) => setDefaultValue({ ...defaultValue, email: e.target.value })} type="email" name="email"  />
            </Field>
              <Label htmlFor="phone-1">Phone</Label>
              <Input id="phone-1" value={defaultValue.phone} onChange={(e) => setDefaultValue({ ...defaultValue, phone: e.target.value })} type="text" name="phone"  />
            </Field>
            
          </FieldGroup>
          <hr className="my-4 border-t border-gray-200" />
           <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" form="patient-form">Save changes</Button>
          </DialogFooter>
          </form>
        </DialogContent>
       
    </Dialog>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {patients.map((patient) => (
          <TableRow key={patient.id}>
            <TableCell className="font-medium">{patient.name}</TableCell>
            <TableCell>{patient.email}</TableCell>
            <TableCell>{patient.phone}</TableCell>
            <TableCell>{patient.isActive ? <p className="text-green-700">Active</p> : <p className="text-red-500">Inactive</p>}</TableCell>
            <TableCell className="text-right">
              <Button onClick={handleEdit(patient)} variant="ghost" size="sm">
                Edit
              </Button>
              {patient.isActive ? (
                <Button onClick={handleDeactivate(patient.id)}  variant="destructive" size="sm">
                  Deactivate
                </Button>
              ) : (
                <Button onClick={handleActivate(patient.id)} variant="default" size="sm">
                  Activate
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </>
  )
}
