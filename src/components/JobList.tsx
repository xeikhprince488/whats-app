'use client';

import { Job } from './Dashboard';

interface JobListProps {
  jobs: Job[];
  selectedJobId?: string;
  onSelectJob: (job: Job) => void;
}

export default function JobList({ jobs, selectedJobId, onSelectJob }: JobListProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Jobs</h2>
      
      {jobs.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-8">No jobs yet. Upload a CSV to get started.</p>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <button
              key={job.id}
              onClick={() => onSelectJob(job)}
              className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                selectedJobId === job.id
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <p className="text-sm font-medium text-gray-900 truncate flex-1">
                  {job.fileName}
                </p>
                <span className={`ml-2 px-2 py-1 rounded text-xs font-medium ${getStatusColor(job.status)}`}>
                  {job.status}
                </span>
              </div>
              
              <div className="text-xs text-gray-600 space-y-1">
                <p>{job.totalNumbers.toLocaleString()} numbers</p>
                <p>{job.processed.toLocaleString()} processed ({job.progress}%)</p>
                <p className="text-gray-500">{new Date(job.createdAt).toLocaleDateString()}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
