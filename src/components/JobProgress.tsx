'use client';

import { Job } from './Dashboard';

interface JobProgressProps {
  job: Job;
  onStart: (jobId: string) => void;
  onDownload: (jobId: string) => void;
}

export default function JobProgress({ job, onStart, onDownload }: JobProgressProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50';
      case 'processing': return 'text-blue-600 bg-blue-50';
      case 'failed': return 'text-red-600 bg-red-50';
      case 'paused': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const canStart = job.status === 'pending' || job.status === 'paused';
  const canDownload = job.status === 'completed';
  const isProcessing = job.status === 'processing';

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Job Progress</h2>
          <p className="text-sm text-gray-600 mt-1">{job.fileName}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
          {job.status.toUpperCase()}
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progress</span>
            <span className="font-medium">{job.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-green-600 h-full transition-all duration-300 ease-out"
              style={{ width: `${job.progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Total Numbers</p>
            <p className="text-2xl font-bold text-gray-900">{job.totalNumbers.toLocaleString()}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Processed</p>
            <p className="text-2xl font-bold text-gray-900">{job.processed.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-xs text-green-700 mb-1">Successful</p>
            <p className="text-2xl font-bold text-green-700">{job.successful.toLocaleString()}</p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-xs text-red-700 mb-1">Failed</p>
            <p className="text-2xl font-bold text-red-700">{job.failed.toLocaleString()}</p>
          </div>
        </div>

        {isProcessing && (
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-3"></div>
              <p className="text-sm text-blue-900">Processing numbers...</p>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          {canStart && (
            <button
              onClick={() => onStart(job.id)}
              className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              Start Processing
            </button>
          )}
          
          {canDownload && (
            <button
              onClick={() => onDownload(job.id)}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Download Results
            </button>
          )}
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p>Created: {new Date(job.createdAt).toLocaleString()}</p>
          {job.completedAt && (
            <p>Completed: {new Date(job.completedAt).toLocaleString()}</p>
          )}
        </div>
      </div>
    </div>
  );
}
