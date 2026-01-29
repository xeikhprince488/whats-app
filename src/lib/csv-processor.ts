import csv from 'csv-parser';
import { createObjectCsvWriter } from 'csv-writer';
import { Readable } from 'stream';
import { normalizePhoneNumber } from './phone-utils';

export interface CSVRow {
  phone_number: string;
}

export interface ResultRow {
  phone_number: string;
  whatsapp_exists: string;
}

export async function parseCSV(buffer: Buffer): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const numbers: string[] = [];
    const stream = Readable.from(buffer);

    stream
      .pipe(csv())
      .on('data', (row: any) => {
        // Try to find phone number in various column names
        const phoneNumber = 
          row.phone_number || 
          row.phone || 
          row.number || 
          row.Phone || 
          row.PhoneNumber ||
          row['Phone Number'] ||
          Object.values(row)[0]; // Fallback to first column

        if (phoneNumber) {
          const normalized = normalizePhoneNumber(String(phoneNumber));
          if (normalized) {
            numbers.push(normalized);
          }
        }
      })
      .on('end', () => {
        resolve(numbers);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

export async function generateResultCSV(
  results: Array<{ phoneNumber: string; hasWhatsApp: boolean | null }>
): Promise<Buffer> {
  const records = results.map(r => ({
    phone_number: r.phoneNumber,
    whatsapp_exists: r.hasWhatsApp === null ? 'error' : (r.hasWhatsApp ? 'yes' : 'no'),
  }));

  // Create CSV string manually for simplicity
  const header = 'phone_number,whatsapp_exists\n';
  const rows = records.map(r => `${r.phone_number},${r.whatsapp_exists}`).join('\n');
  
  return Buffer.from(header + rows, 'utf-8');
}
