import DomainResolver from "./_components/DomainResolver";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black p-6">
      <main className="flex w-full max-w-3xl flex-col items-center gap-12 py-16 px-4 bg-white dark:bg-black sm:items-start">
        <h1 className="text-4xl font-bold tracking-tight">DNS Resolver Demo</h1>
        <p className="text-zinc-600 dark:text-zinc-400 max-w-prose">
          ใส่ชื่อโดเมน (hostname) แล้วระบบจะเรียก backend ภาษา Go เพื่อแปลงเป็นรายการ
          IP (IPv4 / IPv6). ตัวอย่างเช่น <code>example.com</code>.
        </p>
        <DomainResolver />
        <div className="text-xs text-zinc-400 dark:text-zinc-600 mt-8">
          Backend: Go / Endpoint: <code>/resolve?host=&lt;domain&gt;</code>
        </div>
      </main>
    </div>
  );
}
