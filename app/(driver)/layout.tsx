export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { Home, Clock, FileText, Calendar, LogOut } from 'lucide-react'

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 pb-20">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 safe-area-pb">
        <div className="flex justify-around items-center h-16 px-2">
          <NavItem href="/" icon={<Home size={20} />} label="Home" />
          <NavItem href="/clock" icon={<Clock size={20} />} label="Clock" />
          <NavItem href="/allowances" icon={<FileText size={20} />} label="Claims" />
          <NavItem href="/attendance" icon={<Calendar size={20} />} label="Attendance" />
        </div>
      </nav>
    </div>
  )
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex flex-col items-center gap-0.5 text-gray-500 active:text-blue-600 py-1 px-3">
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </Link>
  )
}
