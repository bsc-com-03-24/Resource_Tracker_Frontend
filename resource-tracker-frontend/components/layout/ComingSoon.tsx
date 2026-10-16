export default function ComingSoon({ title = 'This page' }: { title?: string }) {
  return (
    <section className="coming-soon">
      <h1>{title}</h1>
      <p>This page is not built yet. Check back soon.</p>
    </section>
  );
}
