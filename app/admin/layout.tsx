export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { LayoutDashboard, Users, Clock, FileText, DollarSign, Settings } from 'lucide-react'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-56 bg-white border-r border-gray-200 flex-col">
        <div className="px-4 py-5 border-b border-gray-100">
          <p className="font-bold text-gray-900">🚚 HR System</p>
          <p className="text-xs text-gray-500">Admin Dashboard</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          <NavLink href="/admin" icon={<LayoutDashboard size={16} />} label="Overview" />
          <NavLink href="/admin/attendance" icon={<Clock size={16} />} label="Attendance" />
          <NavLink href="/admin/allowances" icon={<FileText size={16} />} label="Allowances" />
          <NavLink href="/admin/drivers" icon={<Users size={16} />} label="Drivers" />
          <NavLink href="/admin/payroll" icon={<DollarSign size={16} />} label="Payroll" />
          <NavLink href="/admin/settings" icon={<Settings size={16} />} label="Settings" />
        </nav>
      </aside>

      {/* Mobile top nav */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <p className="font-bold text-gray-900">🚚 HR Admin</p>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200">
          <div className="flex justify-around h-14">
            <MobileNavLink href="/admin" icon={<LayoutDashboard size={18} />} label="Home" />
            <MobileNavLink href="/admin/attendance" icon={<Clock size={18} />} label="Attendance" />
            <MobileNavLink href="/admin/allowances" icon={<FileText size={18} />} label="Claims" />
            <MobileNavLink href="/admin/drivers" icon={<Users size={18} />} label="Drivers" />
            <MobileNavLink href="/admin/payroll" icon={<DollarSign size={18} />} label="Payroll" />
          </div>
        </nav>
      </div>
    </div>
  )
}

function NavLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium">
      {icon} {label}
    </Link>
  )
}

function MobileNavLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex flex-col items-center justify-center gap-0.5 text-gray-500 active:text-blue-600 flex-1">
      {icon}
      <span className="text-[10px]">{label}</span>
    </Link>
  )
}
