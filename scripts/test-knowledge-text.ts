import {
  chunkKnowledgeDocument,
  cleanExtractedText,
  htmlToKnowledgeText,
  buildEmbeddingText,
} from "../lib/knowledge-text";
import { getTokenCount } from "../lib/token-utils";

const pdfish = `Refund Policy

Cus-
tomers may request a refund within 30 days of purchase if the
product is unused. Contact support@example.com.

1

SHIPPING
Orders ship within 2 business days. Tracking is emailed after dispatch.

1`;

const cleaned = cleanExtractedText(pdfish, "pdf");
console.log("CLEANED:\n", cleaned, "\n");

const html = `<html><head><title>Help Center</title></head><body><nav>skip</nav><h1>Pricing</h1><p>Starter is 19 dollars per month.</p><h2>Refunds</h2><ul><li>30 day window</li></ul></body></html>`;
const fromHtml = htmlToKnowledgeText(html);
console.log("HTML TITLE", fromHtml.title);
console.log("HTML TEXT", fromHtml.text, "\n");

const long =
  "Pricing\n\n" +
  "Our starter plan costs 19 dollars per month and includes chat. ".repeat(40) +
  "\n\n## Refunds\n\n" +
  "Customers can request a refund within thirty days of purchase. ".repeat(20);

const chunks = chunkKnowledgeDocument(long);
console.log("CHUNKS", chunks.length);
chunks.forEach((chunk, i) => {
  console.log(
    `${i + 1}. ${getTokenCount(chunk.content)} tokens heading=${chunk.heading} preview=${chunk.content.slice(0, 90).replace(/\n/g, " ")}`
  );
});

console.log(
  "EMBED",
  buildEmbeddingText({
    title: "FAQ (Part 1/2)",
    content: chunks[0].content,
    category: "Support",
    heading: chunks[0].heading,
    sourceType: "pdf",
  })
);
