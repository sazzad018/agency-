import React, { useState } from 'react';
import { generateBengaliAdHeadlines } from '../services/geminiService';
import { MegaphoneIcon, LoaderIcon, CopyIcon, CheckCircleIcon } from './icons';

const BengaliAdHeadlineGenerator: React.FC = () => {
    const [productName, setProductName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [headlines, setHeadlines] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    const handleGenerate = async () => {
        if (!productName.trim()) {
            setError('Please enter a product or service name.');
            return;
        }
        setIsLoading(true);
        setError('');
        setHeadlines([]);
        setCopiedIndex(null);

        try {
            const result = await generateBengaliAdHeadlines(productName);
            setHeadlines(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopy = (text: string, index: number) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    return (
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow h-full flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-900">সহজ বাংলা বিজ্ঞাপন হেডলাইন</h3>
                <MegaphoneIcon className="h-6 w-6 text-orange-500" />
            </div>
            <div className="space-y-3 flex-grow flex flex-col">
                <div>
                    <label htmlFor="product-name" className="text-sm font-medium text-slate-600">পণ্যের নাম</label>
                    <input
                        id="product-name"
                        type="text"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="যেমন: প্রিমিয়াম কফি"
                        className="mt-1 w-full bg-slate-100 p-2 rounded-md text-sm"
                    />
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={isLoading}
                    className="w-full px-4 py-2 bg-orange-500 text-white text-sm font-bold rounded-lg hover:bg-orange-600 transition-colors disabled:bg-orange-300"
                >
                    {isLoading ? <LoaderIcon className="h-5 w-5 animate-spin mx-auto" /> : 'হেডলাইন জেনারেট করুন'}
                </button>
                
                <div className="flex-grow pt-3 border-t border-slate-200">
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {headlines.length > 0 && (
                        <div className="space-y-2">
                            {headlines.map((headline, index) => (
                                <div key={index} className="flex items-center justify-between gap-2 p-2 bg-slate-50 rounded-md">
                                    <p className="text-sm font-semibold text-slate-800">{headline}</p>
                                    <button onClick={() => handleCopy(headline, index)} className="p-1.5 text-slate-500 hover:text-slate-800 bg-slate-200 rounded-md hover:bg-slate-300 flex-shrink-0" title="Copy Headline">
                                         {copiedIndex === index ? <CheckCircleIcon className="h-4 w-4 text-green-600" /> : <CopyIcon className="h-4 w-4" />}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BengaliAdHeadlineGenerator;
