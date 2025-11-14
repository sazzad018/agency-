
import React, { useState, useMemo } from 'react';
import type { Client, CompanyInfo } from '../types';
import { CopyIcon, CheckCircleIcon } from './icons';

interface FacebookCampaignGeneratorProps {
  clients: Client[];
  companyInfo: CompanyInfo;
}

const getTodayString = () => new Date().toISOString().split('T')[0];
const getFutureDateString = (days: number) => {
    const today = new Date();
    today.setDate(today.getDate() + days);
    return today.toISOString().split('T')[0];
};

const Card: React.FC<{ title: string; children: React.ReactNode; className?: string; }> = ({ title, children, className }) => (
    <div className={`bg-white p-6 rounded-lg border border-slate-200 shadow-md ${className}`}>
        <h3 className="text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200">{title}</h3>
        {children}
    </div>
);

const FacebookCampaignGenerator: React.FC<FacebookCampaignGeneratorProps> = ({ clients, companyInfo }) => {
    const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id.toString() ?? 'custom');
    const [customClientName, setCustomClientName] = useState('');
    const [budgetOption, setBudgetOption] = useState<string>('10');
    const [customBudget, setCustomBudget] = useState('');
    const [startDate, setStartDate] = useState(getTodayString());
    const [endDate, setEndDate] = useState(getFutureDateString(7));
    const [copySuccess, setCopySuccess] = useState<string | null>(null);
    
    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopySuccess(id);
        setTimeout(() => setCopySuccess(null), 2000);
    };

    const { 
        clientName, 
        dailyBudget, 
        durationDays, 
        totalBudget, 
        generatedName, 
        clientMessage1, 
        clientMessage2,
        clientMessagesCombined
    } = useMemo(() => {
        const name = selectedClientId === 'custom' 
            ? customClientName.trim() 
            : clients.find(c => c.id.toString() === selectedClientId)?.name ?? '';

        const budget = budgetOption === 'custom' 
            ? parseFloat(customBudget) || 0
            : parseFloat(budgetOption);

        const start = new Date(startDate + 'T00:00:00');
        const end = new Date(endDate + 'T00:00:00');
        let days = 0;
        if (start <= end) {
            days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        }

        const total = budget * days;
        
        const formatDate = (date: Date) => {
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            return `${day}-${month}`;
        };

        const formatBengaliDate = (date: Date) => {
             return date.toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
        }
        
        const currency = companyInfo.currency === 'BDT' ? 'BDT' : 'USD';
        const formatCurrency = (amount: number) => {
             try {
                return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
            } catch (e) {
                return `${amount.toFixed(0)} টাকা`;
            }
        };


        const genName = `${name || 'ClientName'} | ${currency}${budget} | ${formatDate(start)}_${formatDate(end)}`;
        
        const msg1 = `আপনার ক্যাম্পেইনটি ${formatBengaliDate(end)} তারিখ রাত ১২ টায় শেষ হবে।`;
        const msg2 = `আপনার ক্যাম্পেইনের নাম: '${genName}'। এই ক্যাম্পেইনের মোট বাজেট ${formatCurrency(total)}।`;
        const combined = `${msg1}\n${msg2}`;

        return {
            clientName: name,
            dailyBudget: budget,
            durationDays: days,
            totalBudget: total,
            generatedName: genName,
            clientMessage1: msg1,
            clientMessage2: msg2,
            clientMessagesCombined: combined
        };
    }, [selectedClientId, customClientName, budgetOption, customBudget, startDate, endDate, clients, companyInfo.currency]);


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">📢 Facebook Campaign Name Generator</h1>
                <p className="text-slate-500 mt-1">Generate consistent campaign names and client-facing messages in seconds.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Generator Form */}
                <Card title="Campaign Details">
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="client-select" className="block text-sm font-medium text-slate-700 mb-1">Client / Page Name</label>
                            <select 
                                id="client-select" 
                                value={selectedClientId} 
                                onChange={(e) => setSelectedClientId(e.target.value)}
                                className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                <option value="custom">-- Enter Manually --</option>
                            </select>
                            {selectedClientId === 'custom' && (
                                <input 
                                    type="text" 
                                    value={customClientName} 
                                    onChange={(e) => setCustomClientName(e.target.value)} 
                                    placeholder="Enter client or page name" 
                                    className="mt-2 w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            )}
                        </div>

                         <div>
                            <label htmlFor="budget-select" className="block text-sm font-medium text-slate-700 mb-1">Daily Budget ({companyInfo.currency})</label>
                            <select 
                                id="budget-select" 
                                value={budgetOption} 
                                onChange={(e) => setBudgetOption(e.target.value)}
                                className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="5">5</option>
                                <option value="10">10</option>
                                <option value="20">20</option>
                                <option value="50">50</option>
                                <option value="custom">-- Custom Amount --</option>
                            </select>
                            {budgetOption === 'custom' && (
                                <input 
                                    type="number" 
                                    value={customBudget} 
                                    onChange={(e) => setCustomBudget(e.target.value)} 
                                    placeholder="Enter custom daily budget" 
                                    className="mt-2 w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            )}
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label htmlFor="start-date" className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
                                <input 
                                    id="start-date" 
                                    type="date" 
                                    value={startDate} 
                                    onChange={e => setStartDate(e.target.value)}
                                    className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                             <div className="flex-1">
                                <label htmlFor="end-date" className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
                                <input 
                                    id="end-date" 
                                    type="date" 
                                    value={endDate} 
                                    min={startDate}
                                    onChange={e => setEndDate(e.target.value)}
                                    className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>

                         <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4">
                            <div className="bg-slate-100 p-3 rounded-lg text-center">
                                <p className="text-sm font-medium text-slate-500">Campaign Duration</p>
                                <p className="text-2xl font-bold text-slate-900">{durationDays} Days</p>
                            </div>
                             <div className="bg-slate-100 p-3 rounded-lg text-center">
                                <p className="text-sm font-medium text-slate-500">Total Budget</p>
                                <p className="text-2xl font-bold text-slate-900">{new Intl.NumberFormat('en-US', { style: 'currency', currency: companyInfo.currency, minimumFractionDigits: 0 }).format(totalBudget)}</p>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Preview */}
                <Card title="Generated Preview">
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Campaign Name</label>
                            <div className="flex items-center gap-2">
                                <p className="flex-1 bg-slate-100 p-3 rounded-md text-slate-800 font-mono text-sm break-all">{generatedName}</p>
                                <button onClick={() => handleCopy(generatedName, 'name')} className="p-2 bg-slate-200 text-slate-600 rounded-md hover:bg-slate-300">
                                    {copySuccess === 'name' ? <CheckCircleIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        <div>
                             <label className="block text-sm font-medium text-slate-700 mb-2">Client Messages (in Bengali)</label>
                             <div className="flex items-start gap-2">
                                <div className="flex-1 bg-slate-100 p-3 rounded-md text-slate-800 space-y-2 text-sm">
                                    <p>{clientMessage1}</p>
                                    <p>{clientMessage2}</p>
                                </div>
                                 <button onClick={() => handleCopy(clientMessagesCombined, 'messages')} className="p-2 bg-slate-200 text-slate-600 rounded-md hover:bg-slate-300">
                                    {copySuccess === 'messages' ? <CheckCircleIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default FacebookCampaignGenerator;
