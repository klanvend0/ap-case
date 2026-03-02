import { useState } from 'react'
import { createFileRoute, redirect, useNavigate, Link } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose,
} from '../components/ui/dialog'
import { api } from '../utils/api'
import { getStoredUser, clearAuth, isAuthenticated } from '../utils/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      if (!isAuthenticated()) throw redirect({ to: '/login' })
      const u = getStoredUser()
      if (u?.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
    }
  },
  component: AdminPage,
})

// ─── Types ───
interface Org { id: string; name: string; createdAt: string; _count?: { users: number; meters: number } }
interface User { id: string; email: string; role: string; organizationId: string | null; organization?: { name: string } | null }
interface Meter { id: string; name: string; organizationId: string; organization?: { name: string }; assignedUsers?: { user: { id: string; email: string } }[] }
interface Assignment { meterId: string; userId: string; meter: { name: string }; user: { email: string } }

function AdminPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = getStoredUser()
  const [tab, setTab] = useState<'orgs' | 'users' | 'meters' | 'assignments'>('orgs')
  const [seedMsg, setSeedMsg] = useState('')

  const handleLogout = () => { clearAuth(); navigate({ to: '/login' }) }

  const seedMutation = useMutation({
    mutationFn: () => api<any>('/seed-test-data', { method: 'POST' }),
    onSuccess: (data) => {
      setSeedMsg(data.message || 'Seeded!')
      queryClient.invalidateQueries()
    },
    onError: (e: Error) => setSeedMsg(e.message),
  })

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">Admin Panel</h1>
            <Link to="/dashboard" className="text-sm text-muted-foreground hover:underline">← Dashboard</Link>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
              {seedMutation.isPending ? 'Seeding...' : '🌱 Seed Test Data'}
            </Button>
            <Badge variant="outline">{user?.role}</Badge>
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>Logout</Button>
          </div>
        </div>
      </header>

      {seedMsg && (
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <div className="rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-800">{seedMsg}</div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        <div className="flex gap-2">
          {(['orgs', 'users', 'meters', 'assignments'] as const).map((t) => (
            <Button key={t} variant={tab === t ? 'default' : 'outline'} size="sm" onClick={() => setTab(t)}>
              {t === 'orgs' ? 'Organizations' : t === 'users' ? 'Users' : t === 'meters' ? 'Meters' : 'Meter Assignments'}
            </Button>
          ))}
        </div>

        {tab === 'orgs' && <OrganizationsTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'meters' && <MetersTab />}
        {tab === 'assignments' && <AssignmentsTab />}
      </main>
    </div>
  )
}

// ─── Organizations ───
function OrganizationsTab() {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data: orgs = [] } = useQuery<Org[]>({
    queryKey: ['organizations'],
    queryFn: () => api<Org[]>('/organizations'),
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => api('/organizations', { method: 'POST', body: { name } }),
    onSuccess: () => { setName(''); setDialogOpen(false); queryClient.invalidateQueries({ queryKey: ['organizations'] }) },
    onError: (e: Error) => setError(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/organizations/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['organizations'] }),
    onError: (e: Error) => setError(e.message),
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Organizations</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm">+ Create</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Organization</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input placeholder="Organization name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && createMutation.mutate(name)} />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={() => createMutation.mutate(name)} disabled={createMutation.isPending}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-destructive">{error}</div>}
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Users</TableHead><TableHead>Meters</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {orgs.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium">{o.name}</TableCell>
                <TableCell>{o._count?.users ?? 0}</TableCell>
                <TableCell>{o._count?.meters ?? 0}</TableCell>
                <TableCell><Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(o.id)}>Delete</Button></TableCell>
              </TableRow>
            ))}
            {orgs.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No organizations</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ─── Users ───
function UsersTab() {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [form, setForm] = useState({ email: '', password: '', role: 'USER' as 'ADMIN' | 'USER', organizationId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data: users = [] } = useQuery<User[]>({ queryKey: ['users'], queryFn: () => api<User[]>('/users') })
  const { data: orgs = [] } = useQuery<Org[]>({ queryKey: ['organizations'], queryFn: () => api<Org[]>('/organizations') })

  const createMutation = useMutation({
    mutationFn: () => {
      const body: any = { email: form.email, password: form.password, role: form.role }
      if (form.role === 'USER' && form.organizationId) body.organizationId = form.organizationId
      return api('/users', { method: 'POST', body })
    },
    onSuccess: () => { setForm({ email: '', password: '', role: 'USER', organizationId: '' }); setDialogOpen(false); queryClient.invalidateQueries({ queryKey: ['users'] }) },
    onError: (e: Error) => setError(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    onError: (e: Error) => setError(e.message),
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Users</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm">+ Create</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create User</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input placeholder="user@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input placeholder="Enter password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="USER">User</SelectItem><SelectItem value="ADMIN">Admin</SelectItem></SelectContent>
                  </Select>
                </div>
                {form.role === 'USER' && (
                  <div className="space-y-2">
                    <Label>Organization</Label>
                    <Select value={form.organizationId} onValueChange={(v) => setForm({ ...form, organizationId: v })}>
                      <SelectTrigger><SelectValue placeholder="Select organization" /></SelectTrigger>
                      <SelectContent>{orgs.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-destructive">{error}</div>}
        <Table>
          <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Organization</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell>{u.email}</TableCell>
                <TableCell><Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>{u.role}</Badge></TableCell>
                <TableCell>{u.organization?.name || '—'}</TableCell>
                <TableCell><Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(u.id)}>Delete</Button></TableCell>
              </TableRow>
            ))}
            {users.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No users</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ─── Meters ───
function MetersTab() {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', organizationId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data: meters = [] } = useQuery<Meter[]>({ queryKey: ['meters'], queryFn: () => api<Meter[]>('/meters') })
  const { data: orgs = [] } = useQuery<Org[]>({ queryKey: ['organizations'], queryFn: () => api<Org[]>('/organizations') })

  const createMutation = useMutation({
    mutationFn: () => api('/meters', { method: 'POST', body: { name: form.name, organizationId: form.organizationId } }),
    onSuccess: () => { setForm({ name: '', organizationId: '' }); setDialogOpen(false); queryClient.invalidateQueries({ queryKey: ['meters'] }) },
    onError: (e: Error) => setError(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/meters/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meters'] }),
    onError: (e: Error) => setError(e.message),
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Meters</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm">+ Create</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Meter</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input placeholder="Meter name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Organization</Label>
                  <Select value={form.organizationId} onValueChange={(v) => setForm({ ...form, organizationId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select organization" /></SelectTrigger>
                    <SelectContent>{orgs.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-destructive">{error}</div>}
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Organization</TableHead><TableHead>Assigned Users</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {meters.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-medium">{m.name}</TableCell>
                <TableCell>{m.organization?.name}</TableCell>
                <TableCell>
                  {m.assignedUsers && m.assignedUsers.length > 0
                    ? m.assignedUsers.map((a) => a.user.email).join(', ')
                    : <span className="text-muted-foreground">All org users</span>}
                </TableCell>
                <TableCell><Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate(m.id)}>Delete</Button></TableCell>
              </TableRow>
            ))}
            {meters.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No meters</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// ─── Meter Assignments (Bonus) ───
function AssignmentsTab() {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [form, setForm] = useState({ meterId: '', userId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data: assignments = [] } = useQuery<Assignment[]>({ queryKey: ['assignments'], queryFn: () => api<Assignment[]>('/meter-assignments') })
  const { data: meters = [] } = useQuery<Meter[]>({ queryKey: ['meters'], queryFn: () => api<Meter[]>('/meters') })
  const { data: allUsers = [] } = useQuery<User[]>({ queryKey: ['users'], queryFn: () => api<User[]>('/users') })
  const users = allUsers.filter((u) => u.role === 'USER')

  const assignMutation = useMutation({
    mutationFn: () => api('/meter-assignments', { method: 'POST', body: { meterId: form.meterId, userId: form.userId } }),
    onSuccess: () => { setForm({ meterId: '', userId: '' }); setDialogOpen(false); queryClient.invalidateQueries({ queryKey: ['assignments'] }) },
    onError: (e: Error) => setError(e.message),
  })

  const removeMutation = useMutation({
    mutationFn: ({ meterId, userId }: { meterId: string; userId: string }) => api(`/meter-assignments/${meterId}/${userId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['assignments'] }),
    onError: (e: Error) => setError(e.message),
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Meter Assignments <Badge variant="secondary">Bonus</Badge></CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm">+ Assign</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Assign Meter to User</DialogTitle></DialogHeader>
              <p className="text-sm text-muted-foreground">When a user has assignments, they can only see those meters.</p>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Meter</Label>
                  <Select value={form.meterId} onValueChange={(v) => setForm({ ...form, meterId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select meter" /></SelectTrigger>
                    <SelectContent>{meters.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>User</Label>
                  <Select value={form.userId} onValueChange={(v) => setForm({ ...form, userId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                    <SelectContent>{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.email}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={() => assignMutation.mutate()} disabled={assignMutation.isPending}>Assign</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-destructive">{error}</div>}
        <Table>
          <TableHeader><TableRow><TableHead>Meter</TableHead><TableHead>User</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {assignments.map((a) => (
              <TableRow key={`${a.meterId}-${a.userId}`}>
                <TableCell className="font-medium">{a.meter.name}</TableCell>
                <TableCell>{a.user.email}</TableCell>
                <TableCell><Button variant="destructive" size="sm" onClick={() => removeMutation.mutate({ meterId: a.meterId, userId: a.userId })}>Remove</Button></TableCell>
              </TableRow>
            ))}
            {assignments.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No assignments</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
