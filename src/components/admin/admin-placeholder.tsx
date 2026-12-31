type AdminPlaceholderProps = {
  title: string;
  description: string;
};

export function AdminPlaceholder({ title, description }: AdminPlaceholderProps) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-8">
      <h1 className="text-2xl font-bold tracking-tight text-black">{title}</h1>
      <p className="mt-2 text-sm text-neutral-500">{description}</p>
      <p className="mt-6 text-sm text-neutral-400">
        Esta sección se habilitará en una próxima etapa.
      </p>
    </section>
  );
}
