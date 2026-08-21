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
import { SelectClinic} from "@/db/schema";
import { toast } from "sonner"
import { useState } from "react"  
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { doctorSchema } from "@/lib/validations/doctor-validations"
import {createDoctor, updateDoctor, deactivateDoctor, activateDoctor} from "@/lib/actions/doctor-actions"
import {specialtyEnum} from "@/db/schema"

type Doctor = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  specialty: string;
  user: {
    id: string;
    email: string;
  } | null;
  isActive: boolean;
  clinic: {
    id: string;
    name: string;
  } | null;
};

type DoctorsHomeProps = {
  clinics: SelectClinic[];
  doctors?: Doctor[];
};

export default function DoctorsHome({ clinics, doctors=[] }: DoctorsHomeProps) {
  const [open, setOpen] = useState(false);
  const emptyClinic = { 
    id: "", 
    userId: "",
    clinicId: "",
    clinicName: "",
    name: "", 
    email: "", 
    phone: "",
    specialty: "",
    isActive: true,

  };
  const [defaultValue, setDefaultValue] = useState(emptyClinic);
  async function handleSubmit(e : React.FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const formData = Object.fromEntries(new FormData(e.currentTarget).entries());
      console.log("Form Data:", formData);
      const result = doctorSchema.safeParse(formData);
      console.log("Validation Result:", result);
      if (!result.success) {
        const errorMessages = result.error.issues.map(issue => issue.message).join(", ");
        toast.error(errorMessages);
        return;
      }
      try {
        if (defaultValue.id) {
          await updateDoctor(defaultValue.id, result.data);
          toast.success("Doctor information updated successfully!");
        } else {
          await createDoctor(result.data);
          toast.success("Doctor information saved successfully!");
        }
        setOpen(false);
      } catch (error) {
        toast.error("An unexpected error occurred.");
        console.error(error);
      }
  }

  function handleDeactivate(id: string) {
    return async () => {
      if (confirm("Are you sure you want to deactivate this doctor?")) {
        try {
        await deactivateDoctor(id);
        toast.success("Doctor deleted successfully!");
        } catch (error) {
          toast.error("Failed to deactivate doctor.");
          console.error(error);
        }
      }
    };
  }


  function handleActivate(id: string) {
    return async () => {
      if (confirm("Are you sure you want to activate this doctor?")) {
        try {
        await activateDoctor(id);
        toast.success("Doctor activated successfully!");
        } catch (error) {
          toast.error("Failed to activate doctor.");
          console.error(error);
        }
      }
    };
  }

  function handleEdit( doctor: Doctor) {
    return () => {
      setDefaultValue({ id: doctor.id, userId: doctor?.user?.id || "", clinicId: doctor?.clinic?.id || "", clinicName: doctor?.clinic?.name || "", name: doctor.name, email: doctor?.user?.email || "", phone: doctor.phone || "" , specialty: doctor.specialty, isActive: doctor.isActive });
      setOpen(true);
    };
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen} >
        <div>
        <DialogTrigger onClick={() => setDefaultValue(emptyClinic)}  asChild>
          <Button>Add Doctor</Button>
        </DialogTrigger>
        </div>
        
        <DialogContent className="w-full">
          <form id="clinic-form-abc" onSubmit={handleSubmit}>
          <br />
          <FieldGroup>
             <Field>
              <Label htmlFor="clinic-1">Clinic</Label>
              <Select 
                value={defaultValue.clinicId}
                onValueChange={(value) =>
                  setDefaultValue((prev) => ({
                    ...prev,
                    clinicId: value,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a clinic" />
                </SelectTrigger>
                <SelectContent>
                  {clinics.map((clinic) => (
                    <SelectItem key={clinic.id} value={clinic.id}>
                      {clinic.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
                <input type="hidden" name="clinicId" value={defaultValue.clinicId} />

            </Field>  
            <Field>
              <Label htmlFor="specialty-1">Specialty</Label>
              <Select
                value={defaultValue.specialty}
                onValueChange={(value) =>
                  setDefaultValue((prev) => ({
                    ...prev,
                    specialty: value,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a specialty" />
                </SelectTrigger>
                <SelectContent>
                  {specialtyEnum.enumValues.map((specialty) => (
                    <SelectItem key={specialty} value={specialty}>
                      {specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
                <input type="hidden" name="specialty" value={defaultValue.specialty} />
            </Field>
            <Field>
              <Label htmlFor="name-1">Name</Label>
              <Input id="name-1" value={defaultValue.name} onChange={(e) => setDefaultValue({ ...defaultValue, name: e.target.value })} type="text" name="name"  />
            </Field>
            <Field>
              <Label htmlFor="name-1">Email</Label>
              <Input id="email-1" value={defaultValue.email} onChange={(e) => setDefaultValue({ ...defaultValue, email: e.target.value })} type="text" name="email"  />
            </Field>
            
            <Field>
              <Label htmlFor="phone-1">Phone</Label>
              <Input id="phone-1" value={defaultValue.phone} onChange={(e) => setDefaultValue({ ...defaultValue, phone: e.target.value })} type="text" name="phone"  />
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
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Clinic</TableHead>
          <TableHead>Specialty</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {doctors.map((doctor) => (
          <TableRow key={doctor.id}>
            <TableCell className="font-medium">{doctor.name}</TableCell>
            <TableCell>{doctor?.user?.email || ""}</TableCell>
            <TableCell>{doctor.clinic?.name || ""}</TableCell>
            <TableCell>{doctor.specialty}</TableCell>
            <TableCell>{doctor.isActive ? <p className="text-primary">Active</p> : <p className="text-destructive">Inactive</p>}</TableCell>
            <TableCell className="text-right">
              <Button onClick={handleEdit(doctor)} variant="secondary" size="sm">
                Edit
              </Button>
              
              {doctor.isActive ? (
                <Button onClick={handleDeactivate(doctor.id)} variant="destructive" size="sm">
                  Deactivate
                </Button>
              ) : (
                <Button onClick={handleActivate(doctor.id)} size="sm">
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
