'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import SupabaseUploadSection from './SupabaseUploadSection';
import JobList from './JobList';
import JobProgress from './JobProgress';
import type { User } from '@supabase/supabase-js';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

export interface Job {
  id: string;
  fileName: string;
  totalNumbers: number;
  processed: number;
  successful: number;
  failed: number;
  status: string;
  progress: number;
  createdAt: string;
  completedAt?: string;
}

export default function SupabaseDashboard({ user, onLogout }: DashboardProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(false);

  const getAuthHeader = async () => {
    const { data: { session } } = await supabaseBrowser.auth.getSession();
    return session?.access_token || '';
  };

  const fetchJobs = useCallback(async () => {
    try {
      const token = await getAuthHeader();
      const response = await fetch('/api/jobs', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch jobs');

      const data = await response.json();
      setJobs(data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    }
  }, []);

  const fetchJobStatus = useCallback(async (jobId: string) => {
    try {
      const token = await getAuthHeader();
      const response = await fetch(`/api/jobs/${jobId}/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch job status');

      const data = await response.json();
      
      setJobs(prev => prev.map(job => 
        job.id === jobId ? { ...job, ...data } : job
      ));

      if (selectedJob?.id === jobId) {
        setSelectedJob(data);
      }
    } catch (error) {
      console.error('Error fetching job status:', error);
    }
  }, [selectedJob]);

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000);
    return () => clearInterval(interval);
  }, [fetchJobs]);

  useEffect(() => {
    if (selectedJob && selectedJob.status === 'processing') {
      const interval = setInterval(() => {
        fetchJobStatus(selectedJob.id);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [selectedJob, fetchJobStatus]);

  const handleUploadSuccess = async (jobId: string) => {
    await fetchJobs();
    const newJob = jobs.find(j => j.id === jobId);
    if (newJob) {
      setSelectedJob(newJob);
    }
  };

  const handleStartJob = async (jobId: string) => {
    try {
      const token = await getAuthHeader();
      const response = await fetch(`/api/jobs/${jobId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to start job');

      await fetchJobs();
    } catch (error: any) {
      alert(error.message || 'Failed to start job');
    }
  };

  const handleDownload = async (jobId: string) => {
    try {
      const token = await getAuthHeader();
      const response = await fetch(`/api/jobs/${jobId}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to download results');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `whatsapp_results_${jobId}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      alert(error.message || 'Failed to download results');
    }
  };

  const handleLogout = async () => {
    await supabaseBrowser.auth.signOut();
    onLogout();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">WhatsApp Bulk Verification</h1>
            <p className="text-sm text-gray-600">Logged in as {user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <SupabaseUploadSection
              getAuthToken={getAuthHeader}
              onUploadSuccess={handleUploadSuccess}
            />

            {selectedJob && (
              <JobProgress
                job={selectedJob}
                onStart={handleStartJob}
                onDownload={handleDownload}
              />
            )}
          </div>

          <div>
            <JobList
              jobs={jobs}
              selectedJobId={selectedJob?.id}
              onSelectJob={(job) => setSelectedJob(job)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
