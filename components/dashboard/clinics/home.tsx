"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {SelectClinic} from "@/db/schema";
import {AddClinic} from "@/components/dashboard/clinics/actions-button";

type ClinicsHomeProps = {
  clinics: SelectClinic[];
};

export default function ClinicsHome({ clinics }: ClinicsHomeProps) {
  return (
    <>
    <AddClinic />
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
              <button>Edit</button>
              <button>Delete</button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </>
  )
}
