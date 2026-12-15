import { NavBar } from '@/components/layout/NavBar'
import { GMCornerShell } from '@/components/layout/GMCornerShell'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavBar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <GMCornerShell />
    </>
  )
}
