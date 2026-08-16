import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"


export default function ClinicsHome() {
  return (
    <Card className="w-full">
      

      <CardContent className="grid gap-4">
        <div className="flex items-center justify-between space-x-2">
          <h4 className="font-medium leading-none">Clinic List</h4>
          <Button size="sm">Add Clinic</Button>
        </div>

        <Separator />

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left">Clinic Name</th>
                <th className="text-left">Location</th>
                <th className="text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Example clinic data */}
              <tr>
                <td>Sunrise Health Clinic</td>
                <td>123 Main St, Cityville</td>
                <td>
                  <Button size="sm" variant="outline">
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" className="ml-2">
                    Delete
                  </Button>
                </td>
              </tr>
              <tr>
                <td>Green Valley Clinic</td>
                <td>456 Oak Ave, Townsville</td>
                <td>
                  <Button size="sm" variant="outline">
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" className="ml-2">
                    Delete
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card> 
  )
}   