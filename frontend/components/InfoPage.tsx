import Link from 'next/link';

export default function InfoPage({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <main className="min-h-screen bg-black text-zinc-100 px-6 py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-violet-400">Back to home</Link>
        <h1 className="mt-8 mb-10 text-4xl font-bold">{title}</h1>
        {items.map(([head, text]) => (
          <section key={head} className="mb-8">
            <h2 className="mb-2 text-xl font-semibold">{head}</h2>
            <p className="leading-relaxed text-zinc-400">{text}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
