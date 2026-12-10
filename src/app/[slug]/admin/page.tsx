// Placeholder da etapa 1. O painel completo entra na etapa 3.
export default async function AdminPage({ params }: PageProps<"/[slug]/admin">) {
  const { slug } = await params;
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <h1 className="text-xl font-bold">Painel {slug}</h1>
      <p className="text-slate-600">Em construção (etapa 3).</p>
    </main>
  );
}
