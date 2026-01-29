import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseCSV } from '@/lib/csv-processor';
import { deduplicateNumbers } from '@/lib/phone-utils';
import { getAuthHeader, verifyAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const auth = getAuthHeader(req);
    if (!auth || !(await verifyAuth(auth.username, auth.password))) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Read file buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Parse CSV
    const phoneNumbers = await parseCSV(buffer);

    if (phoneNumbers.length === 0) {
      return NextResponse.json(
        { error: 'No valid phone numbers found in CSV' },
        { status: 400 }
      );
    }

    // Deduplicate
    const uniqueNumbers = deduplicateNumbers(phoneNumbers);

    // Create job
    const job = await prisma.job.create({
      data: {
        fileName: file.name,
        totalNumbers: uniqueNumbers.length,
        status: 'pending',
      },
    });

    // Create phone number records
    await prisma.phoneNumber.createMany({
      data: uniqueNumbers.map(number => ({
        jobId: job.id,
        phoneNumber: number,
        normalizedNumber: number,
        status: 'pending',
      })),
    });

    return NextResponse.json({
      jobId: job.id,
      totalNumbers: uniqueNumbers.length,
      originalCount: phoneNumbers.length,
      duplicatesRemoved: phoneNumbers.length - uniqueNumbers.length,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Upload failed' },
      { status: 500 }
    );
  }
}
