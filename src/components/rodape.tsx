export function Rodape({ slug }: { slug: string }) {
  const params = new URLSearchParams({
    utm_source: `loja-${slug}`,
    utm_medium: "rodape",
    utm_campaign: "atleticas",
  });
  return (
    <footer className="mt-auto border-t border-slate-200 bg-superficie py-5 text-center text-xs text-slate-500">
      Feito por{" "}
      <a
        href={`https://ozneai.com/?${params.toString()}`}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-slate-700 underline-offset-2 hover:underline"
      >
        Ozne AI
      </a>
    </footer>
  );
}
