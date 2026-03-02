import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Calendar, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

const Vaccination = () => {
    const vaccinations = [
        { id: 1, name: 'COVID-19 (Pfizer-BioNTech)', status: 'Completed', date: '2025-05-20', doses: '2/2', location: 'City Health Center' },
        { id: 2, name: 'Influenza (Annual)', status: 'Completed', date: '2025-11-15', doses: '1/1', location: 'Walgreens Pharmacy' },
        { id: 3, name: 'Hepatitis B', status: 'In Progress', date: '2026-01-10', doses: '1/3', location: 'General Hospital' },
        { id: 4, name: 'Tetanus Booster', status: 'Pending', date: null, doses: '0/1', location: null },
    ];

    return (
        <div className="space-y-10 animate-fade-in">
            <Link to="/patient" className="inline-flex items-center px-5 py-2.5 glass-card rounded-2xl text-indigo-400 hover:text-indigo-300 font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 group border-white/5">
                <ArrowLeft size={16} className="mr-3 group-hover:-translate-x-1 transition-transform" />
                Portal Dashboard
            </Link>

            <div className="flex flex-col items-center text-center mb-10">
                <div className="bg-gradient-to-tr from-emerald-500 to-teal-600 p-5 rounded-[2rem] text-white shadow-2xl mb-6">
                    <ShieldCheck size={48} />
                </div>
                <h1 className="text-4xl font-black text-white tracking-tight leading-none mb-4">Immunization Intelligence</h1>
                <p className="text-slate-400 font-medium text-lg max-w-xl">Track and verify your vaccination records and upcoming boosters.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass-card rounded-[2.5rem] border-white/5 overflow-hidden">
                        <div className="px-10 py-8 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                            <h2 className="text-2xl font-black text-white tracking-tight">Vaccination Log</h2>
                            <button className="px-6 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest border border-emerald-500/20 hover:bg-emerald-500/20 transition-all">Add Record</button>
                        </div>
                        <div className="divide-y divide-white/5">
                            {vaccinations.map((vac) => (
                                <div key={vac.id} className="p-8 hover:bg-white/[0.01] transition-colors group">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div className="flex items-center space-x-6">
                                            <div className={`p-4 rounded-2xl border ${vac.status === 'Completed' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                                                    vac.status === 'In Progress' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                                                        'bg-slate-800 border-white/5 text-slate-500'
                                                }`}>
                                                {vac.status === 'Completed' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-black text-white group-hover:text-emerald-400 transition-colors uppercase tracking-tight">{vac.name}</h3>
                                                <div className="flex items-center space-x-4 mt-1 text-slate-500 text-xs font-bold uppercase tracking-wider">
                                                    <span className="flex items-center"><Calendar size={14} className="mr-1.5" /> {vac.date || 'TBD'}</span>
                                                    <span>• {vac.location || 'Not Assigned'}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-6">
                                            <div className="text-right">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Dosage</p>
                                                <p className="text-white font-black">{vac.doses}</p>
                                            </div>
                                            <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${vac.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                                    vac.status === 'In Progress' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                                        'bg-slate-800 text-slate-500 border-white/5'
                                                }`}>
                                                {vac.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1">
                    <div className="glass-card rounded-[2.5rem] p-8 border-white/5 relative overflow-hidden h-full">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2"></div>
                        <h2 className="text-2xl font-black text-white tracking-tight mb-8 relative z-10">Protection Status</h2>
                        <div className="space-y-8 relative z-10">
                            <div className="p-6 bg-white/5 rounded-3xl border border-white/5">
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-2">Overall Coverage</p>
                                <div className="flex items-end justify-between mb-4">
                                    <span className="text-4xl font-black text-white">75%</span>
                                    <span className="text-emerald-400 text-xs font-bold uppercase">Optimal Range</span>
                                </div>
                                <div className="bg-white/5 h-3 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{ width: '75%' }}></div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest ml-1">Upcoming Events</p>
                                <div className="p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center space-x-4">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white shrink-0 shadow-lg">
                                        <Calendar size={20} />
                                    </div>
                                    <div>
                                        <p className="text-white font-bold text-sm leading-tight">Hepatitis B • Dose 2</p>
                                        <p className="text-indigo-300 text-[10px] font-black uppercase mt-1">Expected: June 2026</p>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-white/5">
                                <p className="text-xs text-slate-500 italic font-medium leading-relaxed">
                                    "Your immunization record is synced with global health standards. Stay protected by keeping up with seasonal boosters."
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Vaccination;
