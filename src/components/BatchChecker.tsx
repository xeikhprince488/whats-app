'use client';

import { useState } from 'react';
import { workingChecker } from '@/lib/working-checker';
import { normalizePhoneNumber } from '@/lib/phone-utils';

interface Result {
  number: string;
  hasWhatsApp: boolean;
  method: string;
  confidence: string;
}

export default function BatchChecker() {
  const [numbers, setNumbers] = useState('');
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState('');

  const handleCheck = async () => {
    const numberList = numbers
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0);

    if (numberList.length === 0) {
      setError('Please enter at least one phone number');
      return;
    }

    setChecking(true);
    setError('');
    setResults([]);
    setProgress({ current: 0, total: numberList.length });

    try {
      const normalizedNumbers = numberList
        .map(n => normalizePhoneNumber(n))
        .filter(n => n !== null) as string[];

      if (normalizedNumbers.length === 0) {
        throw new Error('No valid phone numbers found');
      }

      const checkResults = await workingChecker.checkBatch(
        normalizedNumbers,
        (current, total) => {
          setProgress({ current, total });
        }
      );

      const resultArray: Result[] = [];
      checkResults.forEach((result, number) => {
        resultArray.push({
          number,
          hasWhatsApp: result.hasWhatsApp,
          method: result.method,
          confidence: result.confidence
        });
      });

      setResults(resultArray);
    } catch (err: any) {
      setError(err.message || 'Failed to check numbers');
    } finally {
      setChecking(false);
    }
  };

  const downloadResults = () => {
    const csv = [
      'Phone Number,Has WhatsApp,Method,Confidence',
      ...results.map(r => `${r.number},${r.hasWhatsApp ? 'Yes' : 'No'},${r.method},${r.confidence}`)
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whatsapp_check_results_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const hasWhatsAppCount = results.filter(r => r.hasWhatsApp).length;
  const noWhatsAppCount = results.length - hasWhatsAppCount;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 p-4">
      <div className="max-w-6xl mx-auto pt-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Batch WhatsApp Checker</h1>
          <p className="text-gray-600">Check multiple phone numbers at once</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-semibold mb-4">Enter Phone Numbers</h2>
            <textarea
              value={numbers}
              onChange={(e) => setNumbers(e.target.value)}
              placeholder="+1234567890&#10;+9876543210&#10;+1122334455"
              className="w-full h-64 px-4 py-3 border text-black border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none font-mono text-sm resize-none"
            />
            <p className="text-xs text-gray-500 mt-2">One number per line</p>

            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleCheck}
              disabled={checking}
              className="w-full mt-4 px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {checking ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Checking {progress.current}/{progress.total}...
                </>
              ) : (
                'Check All Numbers'
              )}
            </button>
          </div>

          {/* Results Section */}
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Results</h2>
              {results.length > 0 && (
                <button
                  onClick={downloadResults}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Download CSV
                </button>
              )}
            </div>

            {results.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>No results yet</p>
                </div>
              </div>
            ) : (
              <>
                {/* Summary */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{hasWhatsAppCount}</div>
                    <div className="text-sm text-green-700">Has WhatsApp</div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-gray-600">{noWhatsAppCount}</div>
                    <div className="text-sm text-gray-700">No WhatsApp</div>
                  </div>
                </div>

                {/* Results List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {results.map((result, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border-2 ${
                        result.hasWhatsApp
                          ? 'bg-green-50 border-green-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            result.hasWhatsApp ? 'bg-green-600' : 'bg-gray-400'
                          }`}>
                            {result.hasWhatsApp ? (
                              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            )}
                          </div>
                          <div>
                            <div className="font-mono text-sm font-medium">{result.number}</div>
                            <div className="text-xs text-gray-600">{result.method}</div>
                          </div>
                        </div>
                        <div className={`text-xs font-medium px-2 py-1 rounded ${
                          result.confidence === 'high' ? 'bg-green-100 text-green-700' :
                          result.confidence === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {result.confidence}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
