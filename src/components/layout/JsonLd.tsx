import { serializeJsonLd, type JsonLdObject } from "@/lib/jsonld";

// Structured data, rendered in the body from the screen, not through `expo-router/head`: the server
// renderer creates the Helmet head context and never reads it into the HTML, so a `Head` child
// would not reach the page a search engine fetches. React keeps a non-async script where it is
// rendered, and crawlers read JSON-LD from the body. A script paints nothing, so it shifts nothing.
export default function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
