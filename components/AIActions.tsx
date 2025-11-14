import React, { useState, useCallback } from 'react';
import { SparklesIcon, BrainCircuitIcon, CopyIcon, CheckCircleIcon, XIcon, LoaderIcon } from './icons';
import { 
    generateClientActionPlan, 
    summarizeConversation, 
    suggestProjectTasks, 
    improvePrivacyPolicy 
} from '../services/geminiService';

type PromptContext = 'clientNotes' | 'conversation' | 'projectDescription' | 'privacyPolicy';

interface AIActionsProps {
    textToAnalyze: string | undefined;
    promptContext: PromptContext;
    className?: string;
}

const AIActions: React.FC<AIActionsProps> = ({ textToAnalyze, promptContext, className = '' }) => {
    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState('');
    const [error, setError] = useState('');
    const [modalTitle, setModalTitle] = useState('');
    const [copySuccess, setCopySuccess] = useState(false);

    const handleAnalysis = useCallback(async (mode: 'analyze' | 'think') => {
        if (!textToAnalyze || textToAnalyze.trim().length < 10) {
            alert('Not enough text to analyze.');
            return;
        }

        setIsModalOpen(true);
        setIsLoading(true);
        setError('');
        setResult('');
        setCopySuccess(false);

        try {
            let promise: Promise<string>;
            if (mode === 'think') {
                setModalTitle('Thinking Mode Analysis');
                if (promptContext === 'privacyPolicy') {
                    promise = improvePrivacyPolicy(textToAnalyze);
                } else {
                    // Fallback or specific think prompts can be added here
                    throw new Error("Thinking mode is not configured for this context.");
                }
            } else { // analyze mode
                setModalTitle('Gemini Analysis');
                switch (promptContext) {
                    case 'clientNotes':
                        promise = generateClientActionPlan(textToAnalyze);
                        break;
                    case 'conversation':
                        promise = summarizeConversation(textToAnalyze);
                        break;
                    case 'projectDescription':
                        promise = suggestProjectTasks(textToAnalyze);
                        break;
                    default:
                        throw new Error("Analysis is not configured for this context.");
                }
            }
            const analysisResult = await promise;
            setResult(analysisResult);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    }, [textToAnalyze, promptContext]);
    
    const handleCopy = () => {
        navigator.clipboard.writeText(result.replace(/(\*\*|__)(.*?)\1/g, '$2').replace(/### (.*)/g, '$1\n').replace(/[\*-] /g, ''));
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    };

    const renderMarkdown = (text: string) => {
        const html = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/__(.*?)__/g, '<strong>$1</strong>')
            .replace(/### (.*)/g, '<h3 class="text-lg font-semibold mt-4 mb-2 text-slate-800">$1</h3>')
            .replace(/## (.*)/g, '<h2 class="text-xl font-bold mt-5 mb-3 text-slate-900">$1</h2>')
            .replace(/# (.*)/g, '<h1 class="text-2xl font-bold mt-6 mb-4 text-slate-900">$1</h1>')
            .replace(/[\*-] (.*)/g, '<li class="ml-5 list-disc">$1</li>')
            .replace(/\n/g, '<br />'); // Basic newline to <br>
        return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
    };
    
    const canAnalyze = !!textToAnalyze && textToAnalyze.trim().length >= 10;
    const showThinkButton = promptContext === 'privacyPolicy';
    const showAnalyzeButton = !showThinkButton;

    return (
        <div className={`flex items-center gap-2 ${className}`}>
            {showAnalyzeButton && (
                <button
                    onClick={() => handleAnalysis('analyze')}
                    disabled={!canAnalyze}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title={canAnalyze ? "Analyze with Gemini" : "Add more text to analyze"}
                >
                    <SparklesIcon className="h-4 w-4" />
                    {promptContext === 'projectDescription' ? 'Suggest Tasks' : 'Analyze'}
                </button>
            )}

            {showThinkButton && (
                <button
                    onClick={() => handleAnalysis('think')}
                    disabled={!canAnalyze}
                    className="flex items-center gap-2 px-3 py-1.5 bg-purple-100 text-purple-700 text-xs font-bold rounded-md hover:bg-purple-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title={canAnalyze ? "Improve with Thinking Mode" : "Add more text to analyze"}
                >
                    <BrainCircuitIcon className="h-4 w-4" />
                    Improve with Thinking Mode
                </button>
            )}

            {isModalOpen && (
                 <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-slate-200 transform transition-all" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b border-slate-200 flex-shrink-0">
                            <h2 className="text-xl font-bold text-slate-900">{modalTitle}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-200">
                                <XIcon className="h-6 w-6" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-grow">
                            {isLoading && (
                                <div className="flex flex-col items-center justify-center text-center text-slate-500 h-full">
                                    <LoaderIcon className="h-12 w-12 animate-spin text-blue-600" />
                                    <p className="mt-4 font-semibold">Analyzing... Please wait.</p>
                                    <p className="text-sm">This may take a moment for complex requests.</p>
                                </div>
                            )}
                            {error && <div className="text-red-700 bg-red-100 p-4 rounded-lg">{error}</div>}
                            {result && (
                                <div className="text-slate-700">
                                    {renderMarkdown(result)}
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end p-4 border-t border-slate-200 flex-shrink-0">
                             {result && (
                                <button onClick={handleCopy} className="flex items-center gap-2 px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors">
                                    {copySuccess ? <CheckCircleIcon className="h-5 w-5 text-green-500" /> : <CopyIcon className="h-5 w-5" />}
                                    {copySuccess ? 'Copied!' : 'Copy to Clipboard'}
                                </button>
                             )}
                        </div>
                    </div>
                 </div>
            )}
        </div>
    );
};

export default AIActions;
