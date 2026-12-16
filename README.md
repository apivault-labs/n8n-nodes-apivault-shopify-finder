# Find up to 50 Shopify stores with emails for $0.15 in row charges

[10 built-in n8n workflows, Make and MCP](cloud/README.md) · [Free lead filter builder and cost calculator](https://apivault-labs.github.io/lead-tools/)

[Open the filters on Apify](https://apify.com/apivault_labs/website-leads-database?utm_source=github&utm_medium=integration&utm_campaign=website_leads) · [See the live price](https://apify.com/apivault_labs/website-leads-database/pricing) · [Download the n8n node and six templates](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/releases/tag/v0.5.0)

Search **73M+ website records** across 15 source groups by platform, country, contact availability or traffic. Sources overlap. One domain can occur in multiple groups. A stored email may be out of date.

**Start with a count.** The count has no lead row charges. Export up to 50 matching records for $0.15 in row charges at $3 per 1,000 on all plans. Add $0.00005 per GB at startup and any applicable platform fees. A new export can bill repeated rows.

## Pick an n8n workflow

- [Count US Shopify stores with email before buying rows](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/quickstart-workflow.json)
- [Build a US Shopify prospect sheet with up to 50 stores](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/shopify-to-google-sheets.json)
- [Sync WooCommerce contacts to HubSpot by email](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/woocommerce-to-hubspot.json)
- [Combine Shopify and WooCommerce in one Airtable base](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/ecommerce-to-airtable.json)
- [Find stores with 10,000+ monthly visits and export CSV](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/stores-by-traffic.json)
- [Refresh HubSpot weekly without duplicate contact emails](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/blob/main/examples/weekly-crm.json)

## See the output

| domain | email | company | country |
|---|---|---|---|
| trail.example | hello@trail.example | Trail Supply | US |
| linen.example | sales@linen.example | Linen Studio | US |

Illustrative data only. [Inspect fields and coverage on Apify](https://apify.com/apivault_labs/website-leads-database).

## Your first run

1. On self-hosted n8n, follow the [0.5.0 GitHub release instructions](https://github.com/apivault-labs/n8n-nodes-apivault-shopify-finder/releases/tag/v0.5.0) to install the verified TGZ and restart n8n. Check the registry version before using Community Nodes. Version 0.4.2 lacks the count preview and traffic fix.
2. Open a template above, download its raw JSON and import the file into a new workflow. Select your Apify credential in n8n. Keep tokens out of workflow fields and shared exports.
3. Execute the count template first. Open **Count matches → countSummary**. Check total and isComplete before exporting. Results are segment counts and may overlap. Change the platform or country to match your target export.
4. Import one export template separately. Connect its destination before running. Start with a test sheet or sandbox. Each template is inactive on import. Exports use the latest Actor build, an input limit of 50 and a $0.16 event cap. In v2 a zero traffic bound means no limit on that side. The node alone defaults to a $0.05 cap in v2.

## Destination setup

| Destination | Prepare before running | What changes |
|---|---|---|
| Sheets | Select a spreadsheet with a Leads tab and headers domain, email, company, country | Append or update by domain |
| Airtable | Select a base and table with the same four text fields | Upsert by domain |
| HubSpot | Select OAuth2 with contact read/write access | Create or update by email, including website |
| Traffic CSV | Open the last node's binary output | Download stores with at least 10,000 estimated monthly visits |

The workflows keep the first email and skip malformed addresses or domains. Fewer contacts may reach the destination than were billed. Review existing CRM automation before writing. No template sends outreach.

**Weekly sync** runs Mondays at 09:00 in the workflow timezone after activation. It advances by the delivered page size after a successful sync and stops requesting pages at the end. Manual tests can write contacts and incur charges but do not persist progress. Offsets can shift as the index changes. Email upserts limit duplicates in HubSpot, but repeat exports can still be billed. Disable the schedule on errors and inspect the saved run before restarting.

## Recover a run or continue a large export

Requests to start the Actor identify this integration and version via User-Agent. No extra tracking service is called.

Choose Read Existing Run and enter the run ID to recover results without starting another run. Select Run, Rows and Diagnostics for summary, errors and continuation. For a new paid page paste the complete continuation.resumeInput into Resume Input JSON. Keep the same filters and use a saved cursor within 24 hours. Never share saved cursors or customer data.

[Use Python instead](https://github.com/apivault-labs/website-leads-database-python) · [See the Actor inputs](https://apify.com/apivault_labs/website-leads-database/input-schema)
