
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Client, CompanyInfo } from '../types';
import { PlusIcon, TrashIcon, DownloadIcon, PencilIcon, XIcon } from './icons';

interface LineItem {
  id: number;
  description: string;
  quantity: number;
  price: number;
}

interface CompanyInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    companyInfo: CompanyInfo;
    onSave: (info: CompanyInfo) => void;
}

const CompanyInfoModal: React.FC<CompanyInfoModalProps> = ({ isOpen, onClose, companyInfo, onSave }) => {
    const [localInfo, setLocalInfo] = useState(companyInfo);

    useEffect(() => {
        setLocalInfo(companyInfo);
    }, [companyInfo, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setLocalInfo({ ...localInfo, [e.target.name]: e.target.value });
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(localInfo);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 border border-slate-200" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-900">Edit Company Information</h2>
                    <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-200"><XIcon className="h-6 w-6" /></button>
                </div>
                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                        <input id="name" name="name" type="text" value={localInfo.name} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="address" className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                        <input id="address" name="address" type="text" value={localInfo.address} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                            <input id="phone" name="phone" type="text" value={localInfo.phone} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md" />
                        </div>
                        <div>
                            <label htmlFor="web" className="block text-sm font-medium text-slate-700 mb-1">Website</label>
                            <input id="web" name="web" type="text" value={localInfo.web} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md" />
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="logoColor" className="block text-sm font-medium text-slate-700 mb-1">Brand Color</label>
                            <input id="logoColor" name="logoColor" type="text" value={localInfo.logoColor} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md" />
                        </div>
                         <div>
                            <label htmlFor="currency" className="block text-sm font-medium text-slate-700 mb-1">Default Currency</label>
                            <select id="currency" name="currency" value={localInfo.currency} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md">
                                <option value="USD">USD ($)</option>
                                <option value="BDT">BDT (৳)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="GBP">GBP (£)</option>
                                <option value="INR">INR (₹)</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 rounded-md hover:bg-slate-300">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


interface InvoiceGeneratorProps {
    clients: Client[];
    companyInfo: CompanyInfo;
    onCompanyInfoChange: (info: CompanyInfo) => void;
}

const InvoiceGenerator: React.FC<InvoiceGeneratorProps> = ({ clients, companyInfo, onCompanyInfoChange }) => {
    const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id.toString() ?? '');
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
    const [dueDate, setDueDate] = useState(() => {
        const date = new Date();
        date.setDate(date.getDate() + 30);
        return date.toISOString().split('T')[0];
    });
    const [lineItems, setLineItems] = useState<LineItem[]>([{ id: Date.now(), description: '', quantity: 1, price: 0 }]);
    const [taxRate, setTaxRate] = useState(0);
    const [discount, setDiscount] = useState(0);
    const [notes, setNotes] = useState('Thank you for your business. Please pay within 30 days.');
    const [isCompanyModalOpen, setCompanyModalOpen] = useState(false);
    const [currency, setCurrency] = useState(companyInfo.currency);
    
    const invoicePreviewRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Update the invoice currency if the default company currency changes
        setCurrency(companyInfo.currency);
    }, [companyInfo.currency]);

     useEffect(() => {
        const getNextInvoiceNumber = () => {
            const lastNum = parseInt(localStorage.getItem('lastInvoiceNum') || '0', 10);
            const nextNum = lastNum + 1;
            // Note: In a real app, you'd only increment this on *saving* an invoice.
            // For this simulation, we'll increment on load.
            localStorage.setItem('lastInvoiceNum', nextNum.toString());
            const year = new Date().getFullYear();
            return `INV-${year}-${String(nextNum).padStart(3, '0')}`;
        };
        if (!invoiceNumber) {
            setInvoiceNumber(getNextInvoiceNumber());
        }
    }, [invoiceNumber]);

    const formatCurrency = (amount: number, currencyCode: string) => {
        try {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(amount);
        } catch (e) {
            console.error("Invalid currency code:", currencyCode, e);
            // Fallback for invalid currency codes
            const symbols: Record<string, string> = { 'USD': '$', 'BDT': '৳', 'EUR': '€', 'GBP': '£', 'INR': '₹' };
            return `${symbols[currencyCode] || '$'}${amount.toFixed(2)}`;
        }
    };


    const selectedClient = useMemo(() => {
        return clients.find(c => c.id.toString() === selectedClientId);
    }, [clients, selectedClientId]);

    const subtotal = useMemo(() => {
        return lineItems.reduce((acc, item) => acc + item.quantity * item.price, 0);
    }, [lineItems]);

    const taxAmount = useMemo(() => {
        return subtotal * (taxRate / 100);
    }, [subtotal, taxRate]);

    const total = useMemo(() => {
        return subtotal + taxAmount - discount;
    }, [subtotal, taxAmount, discount]);

    const handleLineItemChange = (id: number, field: keyof Omit<LineItem, 'id'>, value: string | number) => {
        setLineItems(prev => prev.map(item => {
            if (item.id === id) {
                const numericValue = typeof value === 'string' ? parseFloat(value) : value;
                return { ...item, [field]: field === 'description' ? value : (isNaN(numericValue) ? 0 : numericValue) };
            }
            return item;
        }));
    };

    const addLineItem = () => {
        setLineItems(prev => [...prev, { id: Date.now(), description: '', quantity: 1, price: 0 }]);
    };

    const removeLineItem = (id: number) => {
        setLineItems(prev => prev.filter(item => item.id !== id));
    };

    const handleDownloadPdf = () => {
        if (!invoicePreviewRef.current) return;
        
        const printContent = invoicePreviewRef.current.innerHTML;
        
        const htmlTemplate = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Invoice ${invoiceNumber}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { 
                        font-family: sans-serif; 
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    @page { size: A4; margin: 0; }
                    @media print {
                        body { margin: 0; }
                        .invoice-container {
                             box-shadow: none !important;
                             border: none !important;
                        }
                        .edit-button {
                            display: none !important;
                        }
                    }
                </style>
            </head>
            <body class="bg-gray-100">
                <div class="p-8">
                    ${printContent}
                </div>
            </body>
            </html>
        `;
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(htmlTemplate);
            printWindow.document.close();
            setTimeout(() => {
                printWindow.focus();
                printWindow.print();
                printWindow.close();
            }, 500);
        }
    };
    
    const InvoicePreview = () => (
         <div ref={invoicePreviewRef} className="bg-white text-slate-900 rounded-lg p-8 invoice-container">
            <header className="flex justify-between items-start mb-10">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 style={{ color: companyInfo.logoColor }} className="text-4xl font-bold tracking-wider">{companyInfo.name}</h1>
                         <button onClick={() => setCompanyModalOpen(true)} className="p-1 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-200 edit-button" title="Edit Company Info">
                            <PencilIcon className="h-5 w-5" />
                        </button>
                    </div>
                    <p className="text-slate-500">{companyInfo.address}</p>
                    <p className="text-slate-500">{companyInfo.phone} | {companyInfo.web}</p>
                </div>
                <div className="text-right">
                    <h2 className="text-3xl font-semibold text-slate-500 uppercase tracking-widest">Invoice</h2>
                    <p className="mt-2"><strong>No:</strong> {invoiceNumber}</p>
                    <p><strong>Date:</strong> {invoiceDate}</p>
                    <p><strong>Due:</strong> {dueDate}</p>
                </div>
            </header>
            
            <div className="mb-10">
                <h3 className="text-sm font-semibold text-slate-500 uppercase mb-2">Bill To</h3>
                {selectedClient ? (
                    <>
                        <p className="font-bold text-lg">{selectedClient.name}</p>
                        <p>{selectedClient.email}</p>
                    </>
                ) : <p className="text-slate-400">Select a client</p>}
            </div>

            <table className="w-full mb-10">
                <thead style={{ backgroundColor: companyInfo.logoColor }} className="text-white">
                    <tr>
                        <th className="p-3 text-left font-semibold">Description</th>
                        <th className="p-3 text-center font-semibold">Qty</th>
                        <th className="p-3 text-right font-semibold">Unit Price</th>
                        <th className="p-3 text-right font-semibold">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {lineItems.map(item => (
                        <tr key={item.id} className="border-b border-slate-200">
                            <td className="p-3">{item.description || <span className="text-slate-400">Service Description</span>}</td>
                            <td className="p-3 text-center">{item.quantity}</td>
                            <td className="p-3 text-right">{formatCurrency(item.price, currency)}</td>
                            <td className="p-3 text-right font-semibold">{formatCurrency(item.quantity * item.price, currency)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            
            <div className="flex justify-end mb-10">
                <div className="w-full max-w-sm">
                    <div className="flex justify-between py-2 border-b">
                        <span className="text-slate-600">Subtotal</span>
                        <span className="font-semibold">{formatCurrency(subtotal, currency)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                        <span className="text-slate-600">Tax ({taxRate}%)</span>
                        <span className="font-semibold">{formatCurrency(taxAmount, currency)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                        <span className="text-slate-600">Discount</span>
                        <span className="font-semibold text-red-500">-{formatCurrency(discount, currency)}</span>
                    </div>
                    <div style={{ backgroundColor: companyInfo.logoColor }} className="flex justify-between p-3 rounded-md mt-2 text-white">
                        <span className="text-xl font-bold">Total</span>
                        <span className="text-xl font-bold">{formatCurrency(total, currency)}</span>
                    </div>
                </div>
            </div>

            <div>
                <h4 className="font-semibold mb-2">Notes</h4>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{notes}</p>
            </div>
            
             <footer className="text-center text-xs text-slate-400 mt-12 pt-4 border-t">
                <p>Thank you for choosing {companyInfo.name}.</p>
            </footer>
        </div>
    );

    return (
        <div className="h-full flex flex-col space-y-6">
             <CompanyInfoModal 
                isOpen={isCompanyModalOpen}
                onClose={() => setCompanyModalOpen(false)}
                companyInfo={companyInfo}
                onSave={onCompanyInfoChange}
            />
            <div>
                <h1 className="text-3xl font-bold text-slate-900">🧾 Invoice Generator</h1>
                <p className="text-slate-500 mt-1">Create and download professional invoices for your clients.</p>
            </div>
            <div className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-8 overflow-hidden">
                {/* Left: Form */}
                <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6 flex flex-col overflow-y-auto custom-scrollbar">
                     <div className="space-y-4">
                        <h2 className="text-xl font-bold text-slate-900 border-b border-slate-200 pb-2">Invoice Details</h2>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="client" className="block text-sm font-medium text-slate-700 mb-1">Client</label>
                                <select id="client" value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="invoiceNumber" className="block text-sm font-medium text-slate-700 mb-1">Invoice #</label>
                                <input id="invoiceNumber" type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md" />
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="sm:col-span-1">
                                <label htmlFor="currency" className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
                                <select id="currency" value={currency} onChange={e => setCurrency(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="USD">USD ($)</option>
                                    <option value="BDT">BDT (৳)</option>
                                    <option value="EUR">EUR (€)</option>
                                    <option value="GBP">GBP (£)</option>
                                    <option value="INR">INR (₹)</option>
                                </select>
                            </div>
                            <div className="sm:col-span-1">
                                <label htmlFor="invoiceDate" className="block text-sm font-medium text-slate-700 mb-1">Invoice Date</label>
                                <input id="invoiceDate" type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md" />
                            </div>
                            <div className="sm:col-span-1">
                                <label htmlFor="dueDate" className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                                <input id="dueDate" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md" />
                            </div>
                        </div>

                        <h2 className="text-xl font-bold text-slate-900 border-b border-slate-200 pb-2 pt-4">Line Items</h2>
                        <div className="space-y-3">
                           {lineItems.map((item, index) => (
                               <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                                   <input type="text" placeholder="Description" value={item.description} onChange={e => handleLineItemChange(item.id, 'description', e.target.value)} className="col-span-5 bg-slate-100 p-2 rounded-md text-sm" />
                                   <input type="number" placeholder="Qty" value={item.quantity} onChange={e => handleLineItemChange(item.id, 'quantity', e.target.value)} className="col-span-2 bg-slate-100 p-2 rounded-md text-sm" />
                                   <input type="number" placeholder="Price" value={item.price} onChange={e => handleLineItemChange(item.id, 'price', e.target.value)} className="col-span-3 bg-slate-100 p-2 rounded-md text-sm" />
                                   <div className="col-span-2 text-right">
                                       <span className="text-slate-500 text-sm hidden sm:inline">{formatCurrency(item.quantity * item.price, currency)}</span>
                                       {lineItems.length > 1 && (
                                           <button onClick={() => removeLineItem(item.id)} className="p-1 text-slate-500 hover:text-red-500 ml-2"><TrashIcon className="h-4 w-4" /></button>
                                       )}
                                   </div>
                               </div>
                           ))}
                        </div>
                         <button onClick={addLineItem} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-semibold">
                            <PlusIcon className="h-4 w-4 text-blue-600" /> Add Item
                        </button>
                        
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                             <div>
                                <label htmlFor="taxRate" className="block text-sm font-medium text-slate-700 mb-1">Tax Rate (%)</label>
                                <input id="taxRate" type="number" value={taxRate} onChange={e => setTaxRate(parseFloat(e.target.value) || 0)} className="w-full bg-slate-100 p-2 rounded-md" />
                            </div>
                              <div>
                                <label htmlFor="discount" className="block text-sm font-medium text-slate-700 mb-1">Discount</label>
                                <input id="discount" type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} className="w-full bg-slate-100 p-2 rounded-md" />
                            </div>
                        </div>

                         <div>
                            <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">Notes / Terms</label>
                            <textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} rows={4} className="w-full bg-slate-100 p-2 rounded-md"></textarea>
                        </div>
                    </div>
                </div>

                {/* Right: Preview */}
                <div className="relative overflow-y-auto custom-scrollbar">
                    <div className="absolute top-4 right-4 z-10">
                        <button onClick={handleDownloadPdf} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-lg hover:bg-blue-700 transition-colors">
                            <DownloadIcon className="h-5 w-5" /> Download PDF
                        </button>
                    </div>
                    <div className="shadow-lg rounded-lg border border-slate-200">
                        <InvoicePreview />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InvoiceGenerator;
