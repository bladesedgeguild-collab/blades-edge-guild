import { NavBar } from '@/components/layout/NavBar'
import { GMCornerShell } from '@/components/layout/GMCornerShell'

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavBar />
      <main className="flex-1 w-full">
        {children}
      </main>
      <GMCornerShell />
    </>
  )
}
