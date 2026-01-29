import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateResultCSV } from '@/lib/csv-processor';
import { getAuthHeader, verifyAuth } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    // Check authentication
    const auth = getAuthHeader(req);
    if (!auth || !(await verifyAuth(auth.username, auth.password))) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        numbers: {
          where: {
            status: { in: ['completed', 'failed'] },
          },
        },
      },
    });

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    const results = job.numbers.map(n => ({
      phoneNumber: n.normalizedNumber,
      hasWhatsApp: n.hasWhatsApp,
    }));

    const csvBuffer = await generateResultCSV(results);

    return new NextResponse(csvBuffer, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="whatsapp_results_${jobId}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to download results' },
      { status: 500 }
    );
  }
}
