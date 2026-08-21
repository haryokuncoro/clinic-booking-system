"use client"
import { useRouter } from "next/navigation"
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
import {getAllPatients, createPatient, updatePatient, deactivatePatient, activatePatient } from "@/lib/actions/patient-actions"
import { patientSchema } from "@/lib/validations/patient-validations";
import { useTransition, useEffect, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Patient = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  isActive: boolean;
};

type PatientsHomeProps = {
  initialPatients: Patient[];
  total: number;
};
const PAGE_SIZE = 10;

export default function PatientsHome({ initialPatients, total }: PatientsHomeProps) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [patients, setPatients] = useState(initialPatients);
  useEffect(() => {
    startTransition(() => {
      getAllPatients({ page, limit: PAGE_SIZE })
        .then((result) => {
          setPatients(result.data);
        })
        .catch((error) => {
          console.error("Failed to fetch patients:", error);
        });
    });
  }, [initialPatients, page]);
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
          router.refresh();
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
          router.refresh();
        } catch (error) {
          toast.error("Failed to activate patient.");
          console.error(error);
        }
      }
    };
  }

  function handleEdit(patient: Patient) {
    return () => {
      setDefaultValue({ id: patient.id, name: patient.name, email: patient.email || "", phone: patient.phone || ""});
      setOpen(true);
    };
  }

  async function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name")?.toString().toLowerCase() || "";
    const email = formData.get("email")?.toString().toLowerCase() || "";
    const phone = formData.get("phone")?.toString().toLowerCase() || "";

    const filteredPatients = await getAllPatients({ name, email, phone });
    setPatients(filteredPatients.data);
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen} >
        <div>
          <DialogTrigger onClick={() => setDefaultValue(emptyPatient)}  asChild>
            <Button>Add Patient</Button>
          </DialogTrigger>
        </div>
        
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

    <form id="patient-search-form" onSubmit={handleSearchSubmit}>
      <div className="flex items-center gap-2 mb-4">
      <Input type="text" name="name" placeholder="Search name..." />
      <Input type="text" name="email" placeholder="Search email..." />
      <Input type="text" name="phone" placeholder="Search phone..." />
      <Button form="patient-search-form" type="submit">Search</Button>
      <Button type="reset" onClick={() => setPatients(initialPatients)}>Reset</Button>
      </div>
    </form>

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
              <Button onClick={handleEdit(patient)} variant="secondary" size="sm">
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

     <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={page <= 1 || isPending} onClick={() => setPage((current) => current - 1)}>
                            <ChevronLeft /> Previous
                        </Button>
                        <Button variant="outline" size="sm" disabled={page >= totalPages || isPending} onClick={() => setPage((current) => current + 1)}>
                            Next <ChevronRight />
                        </Button>
                    </div>
                </div>
    </>
  )
}
