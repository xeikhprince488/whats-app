import { NextRequest, NextResponse } from 'next/server';
import { jobProcessor } from '@/lib/job-processor';
import { getAuthHeader, verifyAuth } from '@/lib/auth';

export async function POST(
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

    // Start processing in background
    jobProcessor.processJob(jobId).catch(console.error);

    return NextResponse.json({ success: true, message: 'Job started' });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to start job' },
      { status: 500 }
    );
  }
}
