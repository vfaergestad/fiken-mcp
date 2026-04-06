#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { FikenApiClient } from "./api-client.js";

import { register as registerCompanies } from "./tools/companies.js";
import { register as registerAccounts } from "./tools/accounts.js";
import { register as registerBankAccounts } from "./tools/bank-accounts.js";
import { register as registerContacts } from "./tools/contacts.js";
import { register as registerInvoices } from "./tools/invoices.js";
import { register as registerCreditNotes } from "./tools/credit-notes.js";
import { register as registerSales } from "./tools/sales.js";
import { register as registerPurchases } from "./tools/purchases.js";
import { register as registerProducts } from "./tools/products.js";
import { register as registerJournalEntries } from "./tools/journal-entries.js";
import { register as registerTransactions } from "./tools/transactions.js";
import { register as registerInbox } from "./tools/inbox.js";
import { register as registerProjects } from "./tools/projects.js";
import { register as registerTimeTracking } from "./tools/time-tracking.js";
import { register as registerOffers } from "./tools/offers.js";
import { register as registerOrderConfirmations } from "./tools/order-confirmations.js";
import { register as registerAttachments } from "./tools/attachments.js";
import { register as registerCustomerGroups } from "./tools/customer-groups.js";

const config = loadConfig();
const client = new FikenApiClient(config.apiToken);

const server = new McpServer({
  name: "fiken-mcp",
  version: "0.1.0",
});

registerCompanies(server, client);
registerAccounts(server, client);
registerBankAccounts(server, client);
registerContacts(server, client);
registerInvoices(server, client);
registerCreditNotes(server, client);
registerSales(server, client);
registerPurchases(server, client);
registerProducts(server, client);
registerJournalEntries(server, client);
registerTransactions(server, client);
registerInbox(server, client);
registerProjects(server, client);
registerTimeTracking(server, client);
registerOffers(server, client);
registerOrderConfirmations(server, client);
registerAttachments(server, client);
registerCustomerGroups(server, client);

const transport = new StdioServerTransport();
await server.connect(transport);
