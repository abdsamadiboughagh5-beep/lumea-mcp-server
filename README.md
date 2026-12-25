# LUMÉA MCP Server (read-only)

This project adds a remote MCP endpoint for the public LUMÉA storefront:
https://lumea-online-store.netlify.app/

## Included read-only tools

- `get_store_info` — public store contact, delivery, payment and location.
- `list_products` — five products shown on the public homepage and displayed price.
- `get_order_instructions` — explains the WhatsApp/COD ordering flow.
- `read_public_store_page` — fetches and extracts public homepage content.

## Important limitations

The current LUMÉA website is a public storefront. Its order form hands orders off to WhatsApp; this project does **not** connect to a private order database, CRM, payment provider, customer list, or inventory system. It cannot retrieve or change orders. The tools are read-only.

Product names and public descriptions were taken from the visible homepage and should be checked against the current product labels/packaging before making health-related claims.

## Deploy on Netlify

1. Download and unzip this project.
2. Put the folder in a GitHub repository (or add these files to the source repository of the existing LUMÉA site).
3. In Netlify, choose **Add new project → Import an existing project**, connect the repository, and deploy.
4. No build command is required; publish directory can be `.`. Netlify bundles the function from `netlify/functions`.
5. After deployment, the MCP endpoint will be `https://YOUR-SITE-NAME.netlify.app/mcp`.

For the simplest separation, deploy this MCP project as a **separate Netlify site**. It will not modify the live LUMÉA storefront.

## Connect to Claude

In Claude, open **Settings → Connectors → Add custom connector** and paste the deployed endpoint:
`https://YOUR-SITE-NAME.netlify.app/mcp`

If Claude requests an authorization method or rejects this endpoint, do not paste the LUMÉA website URL instead. Share the exact error so the authentication/transport can be adjusted for the connector flow available on your Claude account.

## Local test

Requires Node.js 20+:

```bash
npm install
npx netlify dev
```

The endpoint is normally available at `http://localhost:8888/mcp`. For Claude, deploy publicly over HTTPS; localhost is not a public connector URL.

## Security

The endpoint exposes only public store information and is rate-limited to 30 requests per minute per IP. Do not add customer data, order mutation, admin credentials, or private API keys without implementing authentication and explicit authorization first.
