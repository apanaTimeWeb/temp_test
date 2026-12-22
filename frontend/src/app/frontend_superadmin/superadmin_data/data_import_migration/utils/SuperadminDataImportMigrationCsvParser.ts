// RESPONSIBILITY: Parse uploaded CSV/JSON migration preview rows safely inside data_import_migration.
// FLOW: UploadWizard -> extractImportFileRows -> bounded row array for pre-flight validation

const MAX_PARSED_PREVIEW_ROWS = 5000;

function parseCsvLines(text: string): Record<string, unknown>[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length < 2) return [];

  const splitRow = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitRow(lines[0]);
  if (headers.length === 0) return [];
  const dataLines = lines.slice(1, 1 + MAX_PARSED_PREVIEW_ROWS);
  return dataLines.map((line) => {
    const values = splitRow(line);
    const record: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      if (header) record[header] = values[idx] ?? '';
    });
    return record;
  });
}

export async function extractImportFileRows(
  file: File,
): Promise<{ rows?: Record<string, unknown>[]; rowCount?: number }> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.csv') && !lower.endsWith('.json')) return {};
  try {
    const content = await file.text();
    if (lower.endsWith('.json')) {
      const parsed = JSON.parse(content);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { rows?: unknown }).rows)
          ? (parsed as { rows: unknown[] }).rows
          : [];
      const rows = list
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
        .slice(0, MAX_PARSED_PREVIEW_ROWS);
      return rows.length > 0 ? { rows, rowCount: rows.length } : {};
    }
    const rows = parseCsvLines(content);
    return rows.length > 0 ? { rows, rowCount: rows.length } : {};
  } catch {
    return {};
  }
}
