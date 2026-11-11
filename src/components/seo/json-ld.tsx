import { serializeJsonLd, type JsonLdNode } from "@/lib/structured-data";

/**
 * Bloc de données structurées (JSON-LD). Composant serveur : le bloc est
 * dans le HTML servi, lisible sans exécuter de JavaScript.
 * Un bloc par entité — plus simple à contrôler dans les outils de test.
 */
export function JsonLd({ data }: { data: JsonLdNode | readonly JsonLdNode[] }) {
  const nodes = Array.isArray(data) ? (data as readonly JsonLdNode[]) : [data as JsonLdNode];
  return (
    <>
      {nodes.map((node, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }} />
      ))}
    </>
  );
}
