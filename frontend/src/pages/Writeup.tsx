import { useEffect } from 'react';
import Markdown from 'react-markdown';
import writeupContent from '../data/writeup.md?raw';

export function Writeup() {
  // Track page view
  useEffect(() => {
    document.title = 'Technical Writeup | Lending Portfolio Analysis';
  }, []);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Technical Writeup</h1>
        <p className="text-sm sm:text-base text-gray-600">
          Methodology, data quality, and portfolio insights documentation
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6 sm:p-8">
        <article className="prose prose-slate max-w-none
          prose-headings:text-gray-900
          prose-h1:text-2xl prose-h1:font-bold prose-h1:border-b prose-h1:pb-2 prose-h1:mb-4
          prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-8 prose-h2:mb-4
          prose-h3:text-lg prose-h3:font-semibold prose-h3:mt-6 prose-h3:mb-3
          prose-h4:text-base prose-h4:font-semibold prose-h4:mt-4 prose-h4:mb-2
          prose-p:text-gray-700 prose-p:leading-relaxed
          prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline
          prose-code:bg-gray-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono
          prose-pre:bg-gray-900 prose-pre:text-gray-100 prose-pre:rounded-lg prose-pre:overflow-x-auto
          prose-table:border-collapse prose-table:w-full
          prose-th:bg-gray-100 prose-th:border prose-th:border-gray-300 prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:font-semibold
          prose-td:border prose-td:border-gray-300 prose-td:px-3 prose-td:py-2
          prose-ul:list-disc prose-ul:pl-6
          prose-ol:list-decimal prose-ol:pl-6
          prose-li:text-gray-700
          prose-strong:text-gray-900
          prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-gray-600
          prose-hr:border-gray-200 prose-hr:my-8
        ">
          <Markdown>{writeupContent}</Markdown>
        </article>
      </div>
    </div>
  );
}
