# Shopify and WooCommerce leads in n8n without a community node

[Build a custom filter](https://apivault-labs.github.io/lead-tools/) · [Check Apify pricing](https://apify.com/apivault_labs/website-leads-database/pricing) · [Make blueprint](../make/website-leads.blueprint.json)

Download a JSON file using GitHub's raw download button. In n8n choose Import from File. All workflows start manually. Only built-in nodes are used. You need an Apify account. No credentials are included.

- [Count US Shopify stores with email before exporting](count.json)
- [Export US Shopify stores with business emails to Sheets](shopify-us.json)
- [Build a UK WooCommerce phone and email list](woo-uk.json)
- [Review Canadian Wix sites for a web design agency](wix-ca.json)
- [Find Australian WordPress businesses with a phone number](wordpress-au.json)
- [Shortlist German Magento stores with email and phone](magento-de.json)
- [Export US BigCommerce leads to a deduplicated CSV](bigcommerce-us.json)
- [Prepare a French PrestaShop directory by domain](prestashop-fr.json)
- [Find US Shopify stores with at least 10,000 monthly visits](traffic.json)
- [Combine Shopify and WooCommerce in one UK prospect sheet](mixed.json)

## Before you run

1. Create a Header Auth credential with the name Authorization and the value Bearer followed by a space and your Apify token. Select it on every HTTP Request node. Never add it to the JSON.
2. Start with count.json. Change the platform and country under Configure count to match your target. A zero is a valid result. Counts may include overlapping segments. Startup and platform costs can apply.
3. For an export, import a separate workflow. Check Configure export. Each starts with a 10-row limit at $0.003 per delivered record and a $0.05 event cap. Startup costs $0.00005 per GB and platform fees may apply. Exports can return fewer than ten rows. Review the original run in Apify if a request times out. Set resumeRunId to that run's ID to recover it without starting another paid run.
4. Open Download CSV for the file. To also update Google Sheets, select Google OAuth on Upsert by domain, replace the spreadsheet ID, create the Leads tab with the following headers and enable sendToGoogleSheets in Configure export. For traffic.json append a visits column. Test with a blank spreadsheet. A matching domain updates the existing row.

    domain,company,emails,phones,country,ecommerce_platform,last_found,source_status,export_scope

## Make

Import the separate Make blueprint into a blank scenario. Select your Apify connection in both modules, leave scheduling off and review the 10-row paid limit. Run once and open the CSV output. Recover a timed-out run in Apify before initiating another. Treat downloaded CSV as untrusted data and import fields as text.

## Claude and ChatGPT

In clients that support custom remote MCP servers, review [Apify MCP](https://docs.apify.com/mcp) and use your own authorized account. Availability depends on your plan and workspace. For a limited configuration use the endpoint below. Review permissions before connecting.

    https://mcp.apify.com?tools=apivault_labs/website-leads-database

Example prompt for preparing a query

> Prepare an input for apivault_labs/website-leads-database targeting US Shopify sites with email. Use workflow count and countOnly true. Show the JSON and wait for approval before any run. Never start an export automatically.

If a count result is unavailable in your client, open COUNT_SUMMARY in the original run's key-value store. Do not infer zero from an empty dataset.

These templates have been tested with synthetic data. They are independent examples, without official catalog approval or live destination tests.
