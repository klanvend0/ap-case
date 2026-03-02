import { useState } from 'react'
import { createFileRoute, redirect, useNavigate, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'
import { api } from '../utils/api'
import { getStoredUser, clearAuth, isAuthenticated } from '../utils/auth'

interface MeterReading {
  id: string
  timestamp: string
  indexKwh: number
  consumptionKwh: number | null
}

interface MeterReport {
  meterId: string
  meterName: string
  organizationId: string
  organizationName: string
  totalConsumptionKwh: number
  readings: MeterReading[]
}

interface OrgReport {
  organizationId: string
  organizationName: string
  totalConsumptionKwh: number
}

interface ReportData {
  meters: MeterReport[]
  organizations: OrgReport[]
}

export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    if (typeof window !== 'undefined' && !isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
  component: DashboardPage,
})

function DashboardPage() {
  const navigate = useNavigate()
  const user = getStoredUser()
  const [selectedMeters, setSelectedMeters] = useState<string[]>([])

  const query = selectedMeters.length ? `?meterIds=${selectedMeters.join(',')}` : ''
  const { data: report, isLoading, error } = useQuery<ReportData>({
    queryKey: ['report', selectedMeters],
    queryFn: () => api<ReportData>(`/report${query}`),
  })

  // Always fetch unfiltered to populate the meter dropdown
  const { data: allReport } = useQuery<ReportData>({
    queryKey: ['report'],
    queryFn: () => api<ReportData>('/report'),
  })
  const availableMeters = allReport?.meters.map((m) => ({ id: m.meterId, name: m.meterName })) ?? []

  const handleMeterFilter = (meterId: string) => {
    if (meterId === 'all') {
      setSelectedMeters([])
    } else {
      setSelectedMeters([meterId])
    }
  }

  const handleLogout = () => {
    clearAuth()
    navigate({ to: '/login' })
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-semibold">Energy Monitor</h1>
          <div className="flex items-center gap-3">
            {user?.role === 'ADMIN' && (
              <Link to="/admin">
                <Button variant="outline" size="sm">Admin Panel</Button>
              </Link>
            )}
            <Badge variant="outline">{user?.role}</Badge>
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{(error as Error).message}</div>
        )}

        {/* Organization summary */}
        {report && report.organizations.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {report.organizations.map((org) => (
              <Card key={org.organizationId}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {org.organizationName}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{org.totalConsumptionKwh} kWh</div>
                  <p className="text-xs text-muted-foreground">Last 24 hours</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Meter filter */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Meter Readings (Last 24h)</CardTitle>
              <Select
                value={selectedMeters.length === 0 ? 'all' : selectedMeters[selectedMeters.length - 1]}
                onValueChange={handleMeterFilter}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter meters" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Meters</SelectItem>
                  {availableMeters.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="py-8 text-center text-muted-foreground">Loading...</p>
            ) : !report || report.meters.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No data available</p>
            ) : (
              <div className="space-y-6">
                {report.meters.map((meter) => (
                  <div key={meter.meterId}>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="font-medium">
                        {meter.meterName}{' '}
                        <span className="text-sm text-muted-foreground">
                          ({meter.organizationName})
                        </span>
                      </h3>
                      <Badge>{meter.totalConsumptionKwh} kWh</Badge>
                    </div>
                    {meter.readings.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Timestamp</TableHead>
                            <TableHead className="text-right">Index (kWh)</TableHead>
                            <TableHead className="text-right">Consumption (kWh)</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {meter.readings.map((r) => (
                            <TableRow key={r.id}>
                              <TableCell>
                                {new Date(r.timestamp).toLocaleString()}
                              </TableCell>
                              <TableCell className="text-right">{r.indexKwh}</TableCell>
                              <TableCell className="text-right">
                                {r.consumptionKwh !== null ? r.consumptionKwh : '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <p className="text-sm text-muted-foreground">No readings in the last 24 hours</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
