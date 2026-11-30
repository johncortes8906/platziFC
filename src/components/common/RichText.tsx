import type { RichTextNode } from "@/modules/types";

/**
 * Renderizador mínimo del JSON de Tiptap (jsonb). Cubre lo que produce el
 * editor del admin en F2: párrafos, títulos, listas, citas, negrita, cursiva y enlaces.
 * Los embebidos (YouTube, X, Instagram) llegan con T2.4.
 */
export function RichText({ doc }: { doc: RichTextNode | null | undefined }) {
  if (!doc?.content?.length) return null;
  return <div className="space-y-5 text-lg leading-relaxed text-foreground/90">{doc.content.map(renderNode)}</div>;
}

function renderNode(node: RichTextNode, i: number): React.ReactNode {
  const children = node.content?.map(renderNode);
  switch (node.type) {
    case "paragraph":
      return <p key={i}>{children}</p>;
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      return level <= 2 ? (
        <h2 key={i} className="pt-4 font-display text-2xl font-bold">{children}</h2>
      ) : (
        <h3 key={i} className="pt-2 font-display text-xl font-semibold">{children}</h3>
      );
    }
    case "bulletList":
      return <ul key={i} className="list-disc space-y-2 pl-6 marker:text-primary">{children}</ul>;
    case "orderedList":
      return <ol key={i} className="list-decimal space-y-2 pl-6 marker:text-primary">{children}</ol>;
    case "listItem":
      return <li key={i}>{children}</li>;
    case "blockquote":
      return <blockquote key={i} className="border-l-4 border-primary pl-5 font-display text-xl italic">{children}</blockquote>;
    case "hardBreak":
      return <br key={i} />;
    case "text":
      return applyMarks(node, i);
    default:
      return children ? <div key={i}>{children}</div> : null;
  }
}

function applyMarks(node: RichTextNode, key: number): React.ReactNode {
  let out: React.ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = <strong>{out}</strong>;
    else if (mark.type === "italic") out = <em>{out}</em>;
    else if (mark.type === "link") {
      const href = String(mark.attrs?.href ?? "");
      if (/^(https?:|mailto:|\/)/.test(href)) {
        const external = href.startsWith("http");
        out = (
          <a href={href} className="text-primary underline underline-offset-4" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {out}
          </a>
        );
      }
    }
  }
  return <span key={key}>{out}</span>;
}
