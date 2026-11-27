import Link from 'next/link'

interface AuthCardProps {
  title: string
  description: string
  footer: { text: string; link: string; label: string }
  children: React.ReactNode
}

export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">{description}</p>
        {children}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer.text}{' '}
          <Link href={footer.link} className="font-medium text-primary hover:underline">
            {footer.label}
          </Link>
        </p>
      </div>
    </main>
  )
}
