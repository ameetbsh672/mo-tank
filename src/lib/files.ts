import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { fmt, formatDate, formatTime, type Strings } from './i18n';
import { countAnswers, makeBackup, readBackup, toDateKey, type Slot, type State } from './plan';

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const statusLabel = (t: Strings, s: State, slot: Slot) => {
  const a = s.answers[slot.key];
  if (!a) return t.notAnswered;
  if (a.status === 'partly') return `${t.partly} (${Math.round(a.fraction * 100)}%)`;
  return a.status === 'yes' ? t.came : t.missed;
};

export function logHtml(t: Strings, s: State, slots: Slot[]) {
  const n = countAnswers(s, slots);
  const rows = slots
    .map((slot) => {
      const cells = [
        formatDate(s.lang, slot.date, true),
        `${formatTime(slot.startAt)}\u2013${formatTime(slot.endAt)}`,
        statusLabel(t, s, slot),
        s.answers[slot.key]?.note ?? '',
      ];
      return `<tr>${cells.map((c) => `<td>${escape(c)}</td>`).join('')}</tr>`;
    })
    .join('');
  const heads = [t.pdfDate, t.pdfTime, t.pdfResult, t.pdfPlainNote];
  return `<!doctype html><html lang="${s.lang}"><head><meta charset="utf-8"><style>
    @page { margin: 18mm }
    body { font-family: sans-serif; font-size: 11pt; color: #111 }
    h1 { font-size: 18pt; margin: 0 0 4pt } p { margin: 0 0 8pt; color: #444 }
    table { width: 100%; border-collapse: collapse; margin-top: 10pt }
    th, td { text-align: left; padding: 5pt 6pt; border-bottom: 1px solid #ccc; vertical-align: top }
    thead { display: table-header-group } tr { break-inside: avoid }
  </style></head><body>
    <h1>${escape(t.pdfTitle)}</h1>
    <p>${escape(fmt(t.pdfMade, { d: formatDate(s.lang, toDateKey(new Date()), true) }))}</p>
    <p><b>${escape(t.came)}: ${n.yes} &nbsp; ${escape(t.partly)}: ${n.partly} &nbsp; ${escape(t.missed)}: ${n.no} &nbsp; ${escape(t.notAnswered)}: ${n.unanswered}</b></p>
    <table><thead><tr>${heads.map((h) => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p style="margin-top:12pt">${escape(t.pdfNote)}</p>
  </body></html>`;
}

export async function shareLogPdf(t: Strings, s: State, slots: Slot[]) {
  const { uri } = await Print.printToFileAsync({ html: logHtml(t, s, slots) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.exportPdf });
}

export async function shareBackup(t: Strings, s: State) {
  const file = new File(Paths.cache, `mo-tank-${toDateKey(new Date())}.json`);
  file.create({ overwrite: true });
  await file.write(makeBackup(s));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: t.saveBackup });
}

/** null when the user closes the picker. Throws when the file is not a valid backup. */
export async function pickBackup(): Promise<State | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  return picked.canceled ? null : readBackup(await picked.result.text());
}
