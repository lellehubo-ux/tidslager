// Saves the chosen files on the device: slakt.json and mina-platser.json as data, everything else as attachments.
// The report holds counts and the names of files that could not be read, never their content.
import { attachmentNames, deleteDatabase, errorName, loadData, persistStorage, saveAttachment, saveData } from './db';
import { forgetPrivateData } from './usePrivateData';
import { attachmentFiles, parseImport } from './validate';

export interface ImportReport {
  persons?: number;
  removed?: number;      // living or without birth year
  skipped?: number;      // entries without a name
  places?: number;
  attachments: number;
  unreadable: string[];  // file names only
  persisted?: boolean;
}

export interface StoredCounts {
  persons: number;
  places: number;
  attachments: number;
  missing: number;       // attachments the family file names that are not on the device
}

const isJson = (file: File): boolean => file.name.toLowerCase().endsWith('.json');

async function readJson(file: File): Promise<unknown> {
  return JSON.parse(await file.text()) as unknown;
}

export async function importFiles(files: File[]): Promise<ImportReport> {
  const report: ImportReport = { attachments: 0, unreadable: [] };
  try {
    await saveAll(files, report);
  } finally {
    // Files saved before a failure are on the device, so the branches must read them again either way.
    forgetPrivateData();
  }
  report.persisted = await persistStorage();
  return report;
}

async function saveAll(files: File[], report: ImportReport): Promise<void> {
  for (const file of files) {
    if (!isJson(file)) {
      await saveAttachment(file.name, file);
      report.attachments += 1;
      continue;
    }
    let parsed;
    try {
      parsed = parseImport(await readJson(file));
    } catch (error) {
      console.error('An import file could not be parsed:', errorName(error));
    }
    if (!parsed) {
      report.unreadable.push(file.name);
      continue;
    }
    if (parsed.kind === 'family') {
      await saveData('family', parsed.file);
      report.persons = parsed.file.persons.length;
      report.removed = parsed.removed;
      report.skipped = (report.skipped ?? 0) + parsed.skipped;
    } else {
      await saveData('places', parsed.file);
      report.places = parsed.file.places.length;
      report.skipped = (report.skipped ?? 0) + parsed.skipped;
    }
  }
}

// Removes everything imported on this device: family, places and attachments.
export async function removeAll(): Promise<void> {
  try {
    await deleteDatabase();
  } finally {
    forgetPrivateData();
  }
}

export async function storedCounts(): Promise<StoredCounts> {
  const [family, places, names] = await Promise.all([loadData('family'), loadData('places'), attachmentNames()]);
  const stored = new Set(names);
  return {
    persons: family?.persons.length ?? 0,
    places: places?.places.length ?? 0,
    attachments: names.length,
    missing: family ? attachmentFiles(family).filter((name) => !stored.has(name)).length : 0,
  };
}
