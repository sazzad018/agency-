import React, { useState } from 'react';
import type { AgencyTransaction, TransactionType } from '../types';
import { DollarSignIcon, PlusIcon } from './icons';

interface AgencyLedgerProps {
    transactions: AgencyTransaction[];
    balance: number;
    onAddTransaction: (description: string, amount: number, type: TransactionType) => void;
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
};

const AgencyLedger: React.FC<AgencyLedgerProps> = ({ transactions, balance, onAddTransaction }) => {
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');

    const handleSubmit = (type: TransactionType) => {
        const numericAmount = parseFloat(amount);
        if (description.trim() && !isNaN(numericAmount) && numericAmount > 0) {
            onAddTransaction(description.trim(), numericAmount, type);
            setDescription('');
            setAmount('');
        } else {
            alert('Please enter a valid description and amount.');
        }
    };

    return (
        <div className="space-y-4">
            <div className="bg-slate-100 p-4 rounded-lg text-center">
                <p className="text-sm font-medium text-slate-500">Current Balance</p>
                <p className={`text-3xl font-bold ${balance >= 0 ? 'text-slate-900' : 'text-red-500'}`}>
                    {formatCurrency(balance)}
                </p>
            </div>

            <div className="space-y-2">
                <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Transaction description..."
                    className="w-full bg-slate-100 px-3 py-2 text-sm rounded-md text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex gap-2">
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Amount"
                        className="w-full bg-slate-100 px-3 py-2 text-sm rounded-md text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        onClick={() => handleSubmit('top-up')}
                        className="flex-1 px-3 py-2 bg-green-600 text-white text-xs font-bold rounded-md hover:bg-green-700 transition-colors whitespace-nowrap"
                    >
                        Add Top-up
                    </button>
                    <button
                        onClick={() => handleSubmit('expense')}
                        className="flex-1 px-3 py-2 bg-red-600 text-white text-xs font-bold rounded-md hover:bg-red-700 transition-colors whitespace-nowrap"
                    >
                        Add Expense
                    </button>
                </div>
            </div>

            <div>
                <h4 className="text-sm font-semibold text-slate-600 mb-2">Recent Transactions</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {transactions.length > 0 ? (
                        transactions.slice(0, 20).map(t => (
                            <div key={t.id} className="flex justify-between items-center bg-slate-100 p-2 rounded-md">
                                <div>
                                    <p className="text-sm text-slate-800 font-medium">{t.description}</p>
                                    <p className="text-xs text-slate-500">{t.date}</p>
                                </div>
                                <p className={`text-sm font-semibold ${t.type === 'top-up' ? 'text-green-600' : 'text-red-500'}`}>
                                    {t.type === 'top-up' ? '+' : '-'}{formatCurrency(t.amount)}
                                </p>
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-slate-500 text-center py-4">No transactions yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AgencyLedger;