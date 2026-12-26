interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Safely serializes JSON-LD structured data, escaping `<` to prevent script tag injection.
 */
export function JsonLd({ data }: JsonLdProps) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      // Safe static/server-serialized schema.org JSON-LD with '<' escaped
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
