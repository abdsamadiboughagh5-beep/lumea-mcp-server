
import type { Config } from "@netlify/functions";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";

const STORE_URL = "https://lumea-online-store.netlify.app/";

const STORE = {
  name: "LUMÉA – Beauté & Bien-être",
  website: STORE_URL,
  currency: "MAD",
  advertised_price_mad: 199,
  delivery: "Free delivery in Morocco",
  payment: "Cash on delivery",
  whatsapp: "0605218216",
  email: "lumeabeaty@gmail.com",
  location: "Aït Melloul industrial area, Agadir, Morocco",
};

const PRODUCTS = [
  {
    name: "Magnesium Gummies",
    name_ar: "علكات المغنيسيوم",
    price_mad: 199,
    public_claim_from_store:
      "Magnesium contributes to reducing tiredness and to normal nervous-system function.",
  },
  {
    name: "Vitamin D3 + K2",
    name_ar: "فيتامين D3 + K2",
    price_mad: 199,
    public_claim_from_store:
      "Vitamin D contributes to the maintenance of bones and normal immune function; K2 contributes to bone maintenance.",
  },
  {
    name: "Biotin Gummies",
    name_ar: "علكات البيوتين",
    price_mad: 199,
    public_claim_from_store:
      "Biotin and zinc contribute to the maintenance of hair; zinc contributes to the maintenance of nails.",
  },
  {
    name: "Iron + Vitamin C",
    name_ar: "الحديد + فيتامين C",
    price_mad: 199,
    public_claim_from_store:
      "The store says iron contributes to reducing tiredness and advises testing and consulting a clinician before use.",
  },
  {
    name: "Omega 3",
    name_ar: "أوميغا 3",
    price_mad: 199,
    public_claim_from_store:
      "EPA and DHA contribute to normal heart function. The store warns that this product is unsuitable for people with fish allergy.",
  },
];

function buildServer() {
  const server = new McpServer({
    name: "lumea-store",
    version: "1.0.0",
  });

  server.tool(
    "get_store_info",
    "Read public LUMÉA store information: website, contact, delivery, payment and location. Read-only.",
    {},
    async () => ({
      content: [
        { type: "text", text: JSON.stringify(STORE, null, 2) },
      ],
    }),
  );

  server.tool(
    "list_products",
    "List the five products publicly presented on LUMÉA's website with their displayed price and the store's public product descriptions. These are public catalog details, not medical advice.",
    {},
    async () => ({
      content: [
        { type: "text", text: JSON.stringify(PRODUCTS, null, 2) },
      ],
    }),
  );

  server.tool(
    "get_order_instructions",
    "Explain how a customer places an order on the public LUMÉA website. This tool does not create, modify, or retrieve orders.",
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              steps: [
                "Choose products and quantities on the website.",
                "Enter the customer's name, phone, city, neighbourhood and address in the order form.",
                "Send the order through WhatsApp for confirmation.",
                "Pay cash when the order is delivered.",
              ],
              delivery: STORE.delivery,
              whatsapp: STORE.whatsapp,
              website: STORE.website,
              limitation:
                "The current website sends orders to WhatsApp; this MCP server cannot read an order database because no order-management API is connected.",
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.tool(
    "read_public_store_page",
    "Fetch the public LUMÉA homepage and return readable text for up-to-date public store content. Only fetches the fixed official LUMÉA domain; no customer or private data.",
    {
      section: z
        .enum(["all", "products", "faq", "ordering"])
        .default("all")
        .describe("Which public homepage content to return"),
    },
    async ({ section }) => {
      const response = await fetch(STORE_URL, {
        headers: { "User-Agent": "LUMEA-MCP-ReadOnly/1.0" },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `LUMÉA website returned HTTP ${response.status}.`,
            },
          ],
        };
      }

      const html = await response.text();

      const text = html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<(br|\/p|\/h[1-6]|\/li|\/section|\/div)\b[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s*\n+/g, "\n")
        .trim();

      const terms: Record<string, RegExp> = {
        all: /.*/s,
        products:
          /منتجات|مكملات|مغنيسيوم|فيتامين|الحديد|البيوتين|أوميغا|products/iu,
        faq: /أسئلة شائعة|كيف أدفع|التوصيل|الجيلاتين|حساسية/iu,
        ordering:
          /طلبك|واتساب|الدفع عند الاستلام|العنوان|التوصيل بالمجان/iu,
      };

      const lines = text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const selected =
        section === "all"
          ? lines
          : lines.filter((line) => terms[section].test(line));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                source: STORE_URL,
                section,
                content: selected.join("\n").slice(0, 12000),
                note: "Public website content only. Verify product labels and current packaging before making health-related claims.",
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  return server;
}

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(
      "LUMÉA MCP endpoint. Use POST with the MCP Streamable HTTP protocol.",
      {
        status: 405,
        headers: {
          Allow: "POST",
          "Content-Type": "text/plain; charset=utf-8",
        },
      },
    );
  }

  const server = buildServer();

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  return transport.handleRequest(req);
};

export const config: Config = {
  path: "/mcp",
  rateLimit: {
    windowSize: 60,
    windowLimit: 30,
    aggregateBy: ["ip"],
  },
};
