

import React, { useState, useMemo } from 'react';
import type { Client } from '../types';
import { generateFacebookAdCopy, generateBlogPostIdeas, generateEmailNewsletter } from '../services/geminiService';
import { SparklesIcon, CopyIcon, CheckCircleIcon, LoaderIcon, FacebookIcon, FileTextIcon, InboxIcon } from './icons';

type Tool = 'facebook' | 'blog' | 'email';
type BlogIdea = { title: string; description: string };

const Card: React.FC<{ title: string; children: React.ReactNode; className?: string; }> = ({ title, children, className }) => (
    <div className={`bg-white p-6 rounded-lg border border-slate-200 shadow-md ${className}`}>
        <h3 className="text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200">{title}</h3>
        {children}
    </div>
);

const ContentStudio: React.FC<{ clients: Client[] }> = ({ clients }) => {
    const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id.toString() ?? '');
    const [selectedTool, setSelectedTool] = useState<Tool>('facebook');
    const [tone, setTone] = useState('Friendly');
    
    // Tool-specific inputs
    const [fbProduct, setFbProduct] = useState('');
    const [fbOffer, setFbOffer] = useState('');
    const [blogTopic, setBlogTopic] = useState('');
    const [emailSubject, setEmailSubject] = useState('');
    const [emailPoints, setEmailPoints] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [generatedContent, setGeneratedContent] = useState<string | BlogIdea[] | null>(null);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState(false);

    const tools: { id: Tool; name: string; icon: React.FC<any> }[] = [
        { id: 'facebook', name: 'Facebook Post', icon: FacebookIcon },
        { id: 'blog', name: 'Blog Post Ideas', icon: FileTextIcon },
        { id: 'email', name: 'Email Newsletter', icon: InboxIcon },
    ];
    
    const selectedClient = useMemo(() => clients.find(c => c.id.toString() === selectedClientId), [clients, selectedClientId]);

    const handleGenerate = async () => {
        if (!selectedClient) {
            alert('Please select a client.');
            return;
        }

        setIsLoading(true);
        setError('');
        setGeneratedContent(null);
        setCopySuccess(false);

        try {
            const clientInfo = { name: selectedClient.name, tags: selectedClient.tags };
            let result: string | BlogIdea[];

            switch (selectedTool) {
                case 'facebook':
                    if (!fbProduct.trim() || !fbOffer.trim()) throw new Error('Product/Service and Offer are required.');
                    result = await generateFacebookAdCopy(clientInfo, fbProduct, fbOffer, tone);
                    break;
                case 'blog':
                    if (!blogTopic.trim()) throw new Error('Core Topic is required.');
                    result = await generateBlogPostIdeas(clientInfo, blogTopic, tone);
                    break;
                case 'email':
                    if (!emailSubject.trim() || !emailPoints.trim()) throw new Error('Subject Idea and Main Points are required.');
                    result = await generateEmailNewsletter(clientInfo, emailSubject, emailPoints, tone);
                    break;
                default:
                    throw new Error('Invalid tool selected.');
            }
            setGeneratedContent(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCopy = () => {
        if (!generatedContent) return;
        let textToCopy = '';
        if (typeof generatedContent === 'string') {
            textToCopy = generatedContent;
        } else { // Array of blog ideas
            textToCopy = generatedContent.map(idea => `Title: ${idea.title}\nDescription: ${idea.description}`).join('\n\n');
        }
        navigator.clipboard.writeText(textToCopy);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    };

    const renderMarkdown = (text: string) => {
        let html = text
            .replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold mt-4 mb-2 text-slate-800">$1</h3>')
            .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-5 mb-3 text-slate-900">$1</h2>')
            .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-6 mb-4 text-slate-900">$1</h1>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/__(.*?)__/g, '<strong>$1</strong>')
            .replace(/^\* (.*$)/gim, '<li class="ml-5 list-disc">$1</li>')
            .replace(/^- (.*$)/gim, '<li class="ml-5 list-disc">$1</li>')
            .replace(/\n/g, '<br />');

        html = html.replace(/(<li.*<\/li>)/gs, '<ul>$1</ul>').replace(/<\/ul><br \/><ul>/g, '');
        return <div className="prose prose-sm max-w-none prose-p:text-slate-700 prose-li:text-slate-700" dangerouslySetInnerHTML={{ __html: html }} />;
    };

    const renderForm = () => {
        switch (selectedTool) {
            case 'facebook': return (
                <>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Product / Service</label>
                        <textarea value={fbProduct} onChange={e => setFbProduct(e.target.value)} rows={3} placeholder="e.g., Premium Leather Wallets for Men" className="w-full bg-slate-100 p-2 rounded-md"></textarea>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Key Message / Offer</label>
                        <textarea value={fbOffer} onChange={e => setFbOffer(e.target.value)} rows={3} placeholder="e.g., 20% Eid discount, free shipping" className="w-full bg-slate-100 p-2 rounded-md"></textarea>
                    </div>
                </>
            );
            case 'blog': return (
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Core Topic</label>
                    <textarea value={blogTopic} onChange={e => setBlogTopic(e.target.value)} rows={5} placeholder="e.g., The importance of digital marketing for small businesses in Bangladesh" className="w-full bg-slate-100 p-2 rounded-md"></textarea>
                </div>
            );
            case 'email': return (
                <>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Subject Line Idea</label>
                        <input value={emailSubject} onChange={e => setEmailSubject(e.target.value)} placeholder="e.g., Our biggest sale of the year" className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Main Points (use bullet points)</label>
                        <textarea value={emailPoints} onChange={e => setEmailPoints(e.target.value)} rows={4} placeholder="- New product launch&#10;- Special discount for subscribers&#10;- Limited time offer" className="w-full bg-slate-100 p-2 rounded-md"></textarea>
                    </div>
                </>
            );
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">🎨 Content Studio</h1>
                <p className="text-slate-500 mt-1">Generate high-quality marketing content for your clients with AI.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls */}
                <div className="lg:col-span-1 space-y-6">
                    <Card title="1. Select Tool">
                        <div className="space-y-2">
                            {tools.map(tool => (
                                <button key={tool.id} onClick={() => setSelectedTool(tool.id)}
                                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${selectedTool === tool.id ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 hover:bg-slate-200'}`}>
                                    <tool.icon className={`h-6 w-6 ${selectedTool === tool.id ? 'text-white' : 'text-slate-600'}`} />
                                    <span className="font-semibold">{tool.name}</span>
                                </button>
                            ))}
                        </div>
                    </Card>
                    <Card title="2. Provide Details">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Client</label>
                                <select value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md">
                                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            {renderForm()}
                             <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Tone of Voice</label>
                                <select value={tone} onChange={e => setTone(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md">
                                    <option>Friendly</option>
                                    <option>Professional</option>
                                    <option>Humorous</option>
                                    <option>Persuasive</option>
                                    <option>Informative</option>
                                </select>
                            </div>
                            <button onClick={handleGenerate} disabled={isLoading} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors disabled:bg-blue-400">
                                {isLoading ? <><LoaderIcon className="h-5 w-5 animate-spin" /> Generating...</> : <><SparklesIcon className="h-5 w-5" /> Generate Content</>}
                            </button>
                        </div>
                    </Card>
                </div>

                {/* Output */}
                <div className="lg:col-span-2">
                    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-md h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-200">
                           <h3 className="text-xl font-bold text-slate-900">3. Generated Content</h3>
                           {generatedContent && (
                                <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-1.5 bg-slate-200 text-slate-800 text-xs font-bold rounded-md hover:bg-slate-300">
                                    {copySuccess ? <CheckCircleIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                                    {copySuccess ? 'Copied!' : 'Copy'}
                                </button>
                           )}
                        </div>
                        <div className="flex-grow bg-slate-50 rounded-lg p-4 overflow-y-auto custom-scrollbar min-h-[500px]">
                           {isLoading && <div className="flex items-center justify-center h-full text-slate-500"><LoaderIcon className="h-8 w-8 animate-spin" /></div>}
                           {error && <div className="text-red-600 bg-red-100 p-3 rounded-md">{error}</div>}
                           {generatedContent && !isLoading && (
                               typeof generatedContent === 'string' ? renderMarkdown(generatedContent) : (
                                   <div className="space-y-4">
                                       {generatedContent.map((idea, index) => (
                                           <div key={index} className="p-3 bg-white rounded-md border border-slate-200">
                                               <h4 className="font-bold text-blue-700">{idea.title}</h4>
                                               <p className="text-sm text-slate-600 mt-1">{idea.description}</p>
                                           </div>
                                       ))}
                                   </div>
                               )
                           )}
                           {!isLoading && !generatedContent && !error && <div className="flex items-center justify-center h-full text-center text-slate-500"><p>Your AI-generated content will appear here.</p></div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContentStudio;
