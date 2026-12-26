// RESPONSIBILITY: Safe browser download trigger for UTF-8 BOM CSV exports from the members directory API.

export function triggerDirectoryCsvDownload(filename: string, csv: string): void {
  const csvContent = csv.startsWith('\uFEFF') ? csv : `\uFEFF${csv}`;
  const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }));
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: filename,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
