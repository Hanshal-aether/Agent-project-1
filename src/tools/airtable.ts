import { experimental_createMCPClient as createMCPClient } from '@ai-sdk/mcp';

type ToolMap = Record<string, { execute: (args: unknown) => Promise<McpResult> }>;

type McpResult = {
  isError?: boolean;
  content?: { text?: string }[];
  structuredContent?: unknown;
};

export type AirtableClient = {
  tools: ToolMap;
  tableIds: Record<string, string>; // table name -> tbl...
  fieldIds: Record<string, Record<string, string>>; // table name -> field name -> fld...
  close: () => Promise<void>;
};

function unwrap(result: McpResult) {
  if (result.isError) {
    const msg = result.content?.[0]?.text ?? 'Unknown Airtable MCP error';
    throw new Error(`Airtable write failed: ${msg}`);
  }
  if (result.structuredContent) return result.structuredContent as any;
  try {
    return JSON.parse(result.content?.[0]?.text ?? '{}');
  } catch {
    return {};
  }
}

/**
 * Opens the Airtable hosted MCP connection and resolves the table/field ID maps
 * once. Call `close()` in a `finally` block when done.
 */
export async function getAirtableMcp(): Promise<AirtableClient> {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!apiKey || !baseId) {
    throw new Error(
      'AIRTABLE_API_KEY and AIRTABLE_BASE_ID are required. Create a free Airtable base and a personal access token — see README.md.',
    );
  }

  const client = await createMCPClient({
    transport: {
      type: 'http',
      url: 'https://mcp.airtable.com/mcp/',
      headers: { Authorization: `Bearer ${apiKey}` },
    },
  });

  const tools = (await client.tools()) as unknown as ToolMap;

  const required = [
    'list_tables_for_base',
    'list_records_for_table',
    'create_records_for_table',
    'update_records_for_table',
    'delete_records_for_table',
  ];
  for (const name of required) {
    if (!tools[name]) {
      throw new Error(`Airtable MCP server is missing expected tool "${name}". Cannot continue.`);
    }
  }

  const listResult = unwrap(await tools.list_tables_for_base.execute({ baseId }));
  const tableIds: Record<string, string> = {};
  const fieldIds: Record<string, Record<string, string>> = {};

  for (const t of listResult.tables ?? []) {
    tableIds[t.name] = t.id;
    fieldIds[t.name] = {};
    for (const f of t.fields ?? []) {
      fieldIds[t.name][f.name] = f.id;
    }
  }

  return {
    tools,
    tableIds,
    fieldIds,
    close: () => client.close(),
  };
}

function normalizeDomain(companyName: string): string {
  return companyName
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\.[a-z]{2,}$/, '')
    .replace(/[^a-z0-9]/g, '');
}
export { normalizeDomain };

export async function upsertProspect(client: AirtableClient, prospect: Record<string, unknown>) {
  const tableId = client.tableIds['Prospects'];
  const fields = client.fieldIds['Prospects'];
  const domainFieldId = fields['domain'];

  const listResult = unwrap(
    await client.tools.list_records_for_table.execute({
      baseId: process.env.AIRTABLE_BASE_ID,
      tableId,
      filters: { operands: [{ operator: '=', operands: [domainFieldId, prospect.domain] }] },
    }),
  );
  const records = listResult.records ?? [];
  if (records.length > 1) {
    throw new Error(`More than one Prospects row found for domain "${prospect.domain}" — refusing to upsert.`);
  }

  const fieldPayload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(prospect)) {
    const fid = fields[key];
    if (!fid) continue; // skip fields not present in the Airtable schema (e.g. computed)
    fieldPayload[fid] = Array.isArray(value) ? JSON.stringify(value, null, 2).replace(/^\[|\]$/g, '') : value;
  }
  // status defaults to 'researched' on first insert
  if (fields['status'] && records.length === 0) {
    fieldPayload[fields['status']] = 'researched';
  }

  if (records.length === 1) {
    await client.tools.update_records_for_table.execute({
      baseId: process.env.AIRTABLE_BASE_ID,
      tableId,
      records: [{ id: records[0].id, fields: fieldPayload }],
      typecast: true,
    });
    return records[0].id as string;
  } else {
    const created = unwrap(
      await client.tools.create_records_for_table.execute({
        baseId: process.env.AIRTABLE_BASE_ID,
        tableId,
        records: [{ fields: fieldPayload }],
        typecast: true,
      }),
    );
    return created.records[0].id as string;
  }
}

export async function getProspectByDomain(client: AirtableClient, domain: string) {
  const tableId = client.tableIds['Prospects'];
  const fields = client.fieldIds['Prospects'];
  const listResult = unwrap(
    await client.tools.list_records_for_table.execute({
      baseId: process.env.AIRTABLE_BASE_ID,
      tableId,
      filters: { operands: [{ operator: '=', operands: [fields['domain'], domain] }] },
    }),
  );
  const record = (listResult.records ?? [])[0];
  if (!record) return null;
  const idToName = Object.fromEntries(Object.entries(fields).map(([n, id]) => [id, n]));
  const out: Record<string, unknown> = { id: record.id };
  for (const [fid, val] of Object.entries(record.cellValuesByFieldId ?? {})) {
    out[idToName[fid] ?? fid] = val;
  }
  return out;
}

export async function getProspectIdByDomain(client: AirtableClient, domain: string) {
  const p = await getProspectByDomain(client, domain);
  return p ? (p.id as string) : null;
}

export async function createOutreach(
  client: AirtableClient,
  prospectId: string,
  outreach: { subjectLine: string; emailBody: string; angleReasoning: string },
) {
  const tableId = client.tableIds['Outreach'];
  const fields = client.fieldIds['Outreach'];

  const fieldPayload: Record<string, unknown> = {
    [fields['subjectLine']]: outreach.subjectLine,
    [fields['emailBody']]: outreach.emailBody,
    [fields['angleReasoning']]: outreach.angleReasoning,
    [fields['prospect']]: [prospectId],
  };
  if (fields['status']) fieldPayload[fields['status']] = 'draft';

  const created = unwrap(
    await client.tools.create_records_for_table.execute({
      baseId: process.env.AIRTABLE_BASE_ID,
      tableId,
      records: [{ fields: fieldPayload }],
      typecast: true,
    }),
  );
  return created.records[0].id as string;
}

export async function listOutreachByProspectId(client: AirtableClient, prospectId: string) {
  const tableId = client.tableIds['Outreach'];
  const fields = client.fieldIds['Outreach'];
  const listResult = unwrap(
    await client.tools.list_records_for_table.execute({
      baseId: process.env.AIRTABLE_BASE_ID,
      tableId,
    }),
  );
  const matches = (listResult.records ?? []).filter((r: any) => {
    const val = r.cellValuesByFieldId?.[fields['prospect']];
    if (!Array.isArray(val)) return false;
    return val.some((entry: any) => entry === prospectId || entry?.id === prospectId);
  });
  return matches.map((r: any) => r.id as string);
}

export async function deleteProspectByDomain(client: AirtableClient, domain: string) {
  const id = await getProspectIdByDomain(client, domain);
  if (!id) return 0;
  await client.tools.delete_records_for_table.execute({
    baseId: process.env.AIRTABLE_BASE_ID,
    tableId: client.tableIds['Prospects'],
    recordIds: [id],
  });
  return 1;
}

export async function deleteOutreachByProspect(client: AirtableClient, domain: string) {
  const id = await getProspectIdByDomain(client, domain);
  if (!id) return 0;
  const outreachIds = await listOutreachByProspectId(client, id);
  if (outreachIds.length === 0) return 0;
  await client.tools.delete_records_for_table.execute({
    baseId: process.env.AIRTABLE_BASE_ID,
    tableId: client.tableIds['Outreach'],
    recordIds: outreachIds,
  });
  return outreachIds.length;
}
