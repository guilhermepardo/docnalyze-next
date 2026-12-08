export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
    return (
        <div className="mx-auto w-full max-w-[960px] px-4">
            <main className="max-w-[22rem] py-8">
                {children}
            </main>
        </div>
    )
}
