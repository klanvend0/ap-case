import { useState, useEffect, useCallback, useRef } from 'react'
import { createFileRoute, redirect, useNavigate, Link } from '@tanstack/react-router'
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
  const user = getStoredUser()
  const [tab, setTab] = useState<'orgs' | 'users' | 'meters' | 'assignments'>('orgs')
  const [seedLoading, setSeedLoading] = useState(false)
  const [seedMsg, setSeedMsg] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const handleLogout = () => { clearAuth(); navigate({ to: '/login' }) }

  const handleSeed = async () => {
    setSeedLoading(true); setSeedMsg('')
    try {
      const data = await api<any>('/seed-test-data', { method: 'POST' })
      setSeedMsg(data.message || 'Seeded!')
      setRefreshKey((k) => k + 1)
    } catch (e: any) { setSeedMsg(e.message) }
    finally { setSeedLoading(false) }
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">Admin Panel</h1>
            <Link to="/dashboard" className="text-sm text-muted-foreground hover:underline">← Dashboard</Link>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleSeed} disabled={seedLoading}>
              {seedLoading ? 'Seeding...' : '🌱 Seed Test Data'}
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

        {tab === 'orgs' && <OrganizationsTab refreshKey={refreshKey} />}
        {tab === 'users' && <UsersTab refreshKey={refreshKey} />}
        {tab === 'meters' && <MetersTab refreshKey={refreshKey} />}
        {tab === 'assignments' && <AssignmentsTab refreshKey={refreshKey} />}
      </main>
    </div>
  )
}

// ─── Organizations ───
function OrganizationsTab({ refreshKey }: { refreshKey: number }) {
  const [orgs, setOrgs] = useState<Org[]>([])
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(async () => {
    try { setOrgs(await api<Org[]>('/organizations')) } catch (e: any) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load, refreshKey])

  const handleCreate = async () => {
    if (!name.trim()) return
    setError('')
    try { await api('/organizations', { method: 'POST', body: { name } }); setName(''); setDialogOpen(false); load() }
    catch (e: any) { setError(e.message) }
  }
  const handleDelete = async (id: string) => {
    try { await api(`/organizations/${id}`, { method: 'DELETE' }); load() }
    catch (e: any) { setError(e.message) }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Organizations</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">+ Create</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Organization</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input placeholder="Organization name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreate()} />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button onClick={handleCreate}>Create</Button>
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
                <TableCell><Button variant="destructive" size="sm" onClick={() => handleDelete(o.id)}>Delete</Button></TableCell>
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
function UsersTab({ refreshKey }: { refreshKey: number }) {
  const [users, setUsers] = useState<User[]>([])
  const [orgs, setOrgs] = useState<Org[]>([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({ email: '', password: '', role: 'USER' as 'ADMIN' | 'USER', organizationId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const [u, o] = await Promise.all([api<User[]>('/users'), api<Org[]>('/organizations')])
      setUsers(u); setOrgs(o)
    } catch (e: any) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load, refreshKey])

  const handleCreate = async () => {
    setError('')
    try {
      const body: any = { email: form.email, password: form.password, role: form.role }
      if (form.role === 'USER' && form.organizationId) body.organizationId = form.organizationId
      await api('/users', { method: 'POST', body })
      setForm({ email: '', password: '', role: 'USER', organizationId: '' }); setDialogOpen(false); load()
    } catch (e: any) { setError(e.message) }
  }
  const handleDelete = async (id: string) => {
    try { await api(`/users/${id}`, { method: 'DELETE' }); load() }
    catch (e: any) { setError(e.message) }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Users</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">+ Create</Button>
            </DialogTrigger>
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
                <Button onClick={handleCreate}>Create</Button>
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
                <TableCell><Button variant="destructive" size="sm" onClick={() => handleDelete(u.id)}>Delete</Button></TableCell>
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
function MetersTab({ refreshKey }: { refreshKey: number }) {
  const [meters, setMeters] = useState<Meter[]>([])
  const [orgs, setOrgs] = useState<Org[]>([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', organizationId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const [m, o] = await Promise.all([api<Meter[]>('/meters'), api<Org[]>('/organizations')])
      setMeters(m); setOrgs(o)
    } catch (e: any) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load, refreshKey])

  const handleCreate = async () => {
    setError('')
    try {
      await api('/meters', { method: 'POST', body: { name: form.name, organizationId: form.organizationId } })
      setForm({ name: '', organizationId: '' }); setDialogOpen(false); load()
    } catch (e: any) { setError(e.message) }
  }
  const handleDelete = async (id: string) => {
    try { await api(`/meters/${id}`, { method: 'DELETE' }); load() }
    catch (e: any) { setError(e.message) }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Meters</CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">+ Create</Button>
            </DialogTrigger>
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
                <Button onClick={handleCreate}>Create</Button>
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
                <TableCell><Button variant="destructive" size="sm" onClick={() => handleDelete(m.id)}>Delete</Button></TableCell>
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
function AssignmentsTab({ refreshKey }: { refreshKey: number }) {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [meters, setMeters] = useState<Meter[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({ meterId: '', userId: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const [a, m, u] = await Promise.all([
        api<Assignment[]>('/meter-assignments'),
        api<Meter[]>('/meters'),
        api<User[]>('/users'),
      ])
      setAssignments(a); setMeters(m); setUsers(u.filter((x) => x.role === 'USER'))
    } catch (e: any) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load, refreshKey])

  const handleAssign = async () => {
    setError('')
    try {
      await api('/meter-assignments', { method: 'POST', body: { meterId: form.meterId, userId: form.userId } })
      setForm({ meterId: '', userId: '' }); setDialogOpen(false); load()
    } catch (e: any) { setError(e.message) }
  }
  const handleRemove = async (meterId: string, userId: string) => {
    try { await api(`/meter-assignments/${meterId}/${userId}`, { method: 'DELETE' }); load() }
    catch (e: any) { setError(e.message) }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Meter Assignments <Badge variant="secondary">Bonus</Badge></CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">+ Assign</Button>
            </DialogTrigger>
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
                <Button onClick={handleAssign}>Assign</Button>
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
                <TableCell><Button variant="destructive" size="sm" onClick={() => handleRemove(a.meterId, a.userId)}>Remove</Button></TableCell>
              </TableRow>
            ))}
            {assignments.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No assignments</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
