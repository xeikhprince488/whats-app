import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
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
    });

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    const progress = job.totalNumbers > 0 
      ? Math.round((job.processed / job.totalNumbers) * 100)
      : 0;

    return NextResponse.json({
      id: job.id,
      fileName: job.fileName,
      status: job.status,
      totalNumbers: job.totalNumbers,
      processed: job.processed,
      successful: job.successful,
      failed: job.failed,
      progress,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to get job status' },
      { status: 500 }
    );
  }
}
