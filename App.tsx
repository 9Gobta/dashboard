import React, { useEffect, useState, useMemo } from 'react';
import { fetchRawData, aggregateRecords, parseYear, downloadCSV } from './services/dataService';
import { AggregatedData, PrintRecord, FilterState } from './types';
import { StatCard } from './components/StatCard';
import { DashboardCharts } from './components/DashboardCharts';
import { FilterBar } from './components/FilterBar';
import { ImpactSummary } from './components/ImpactSummary';
import { Printer, FileText, Leaf, RefreshCw, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [allRecords, setAllRecords] = useState<PrintRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter State
  const [filters, setFilters] = useState<FilterState>({
    year: 'All',
    department: 'All',
    userType: 'All',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await fetchRawData();
      setAllRecords(records);
    } catch (err) {
      setError("Failed to load data. Please check your internet connection or the data source.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter Logic and Options Generation
  const { filteredData, filterOptions, filteredRecords } = useMemo(() => {
    if (allRecords.length === 0) {
      return { 
        filteredData: null, 
        filterOptions: { years: [], departments: [], userTypes: [] },
        filteredRecords: []
      };
    }

    // 1. Generate Options for Dropdowns (based on FULL data)
    const years = Array.from(new Set(allRecords.map(r => parseYear(r.date)).filter(y => y !== 'Unknown'))).sort().reverse();
    const departments = Array.from(new Set(allRecords.map(r => r.department.trim().toUpperCase()).filter(d => d !== 'UNASSIGNED'))).sort();
    const userTypes = Array.from(new Set(allRecords.map(r => r.user_type.trim()).filter(t => t !== 'Unknown'))).sort();

    // 2. Apply Filters
    const filtered = allRecords.filter(r => {
      const matchesYear = filters.year === 'All' || parseYear(r.date) === filters.year;
      const matchesDept = filters.department === 'All' || r.department.trim().toUpperCase() === filters.department;
      const matchesType = filters.userType === 'All' || r.user_type.trim() === filters.userType;
      return matchesYear && matchesDept && matchesType;
    });

    // 3. Aggregate
    const aggregated = aggregateRecords(filtered);

    return {
      filteredData: aggregated,
      filterOptions: { years, departments, userTypes },
      filteredRecords: filtered
    };
  }, [allRecords, filters]);

  const handleExport = () => {
    const filename = `ecoprint-export-${filters.year}-${filters.department === 'All' ? 'all' : filters.department}.csv`;
    downloadCSV(filteredRecords, filename);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-800">
      
      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-eco-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-eco-400 to-eco-600 p-2 rounded-xl shadow-lg shadow-eco-500/20">
              <Leaf className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">EcoPrint <span className="text-eco-600">Analytics</span></h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={loadData}
              disabled={loading}
              className="group flex items-center gap-2 px-4 py-2 text-sm font-medium text-eco-700 bg-eco-50 rounded-xl hover:bg-eco-100 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={16} className={`group-hover:rotate-180 transition-transform duration-500 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {loading && (
          <div className="flex flex-col items-center justify-center h-[60vh] animate-pulse">
            <div className="w-16 h-16 border-4 border-eco-100 border-t-eco-500 rounded-full animate-spin mb-6"></div>
            <p className="text-gray-400 font-medium">Loading environmental data...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-8 text-center max-w-lg mx-auto mt-10">
            <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="text-red-500" size={32} />
            </div>
            <h3 className="text-xl font-bold text-red-900 mb-2">Failed to load data</h3>
            <p className="text-red-600/80 mb-6">{error}</p>
            <button 
              onClick={loadData}
              className="px-6 py-2.5 bg-white border border-red-200 text-red-600 rounded-xl hover:bg-red-50 font-semibold transition-colors shadow-sm"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredData && (
          <div className="space-y-8">
            
            {/* Filter Section with Export Button */}
            <FilterBar 
              filters={filters} 
              setFilters={setFilters} 
              options={filterOptions} 
              onExport={handleExport}
              canExport={!loading && filteredRecords.length > 0}
            />

            {/* Impact Summary Section */}
            <div className="animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
              <ImpactSummary impact={filteredData.impact} />
            </div>

            {/* Header Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <StatCard 
                title="Total Sheets Consumed" 
                value={filteredData.totalSheets.toLocaleString()} 
                icon={FileText}
                colorClass="text-emerald-600"
                bgClass="bg-emerald-50"
                subtitle="Sheets of paper used based on filters"
              />
              <StatCard 
                title="Total Print Jobs" 
                value={filteredData.totalRequests.toLocaleString()} 
                icon={Printer} 
                colorClass="text-blue-600"
                bgClass="bg-blue-50"
                subtitle="Individual print requests processed"
              />
              <StatCard 
                title="Paper Saved (Est.)" 
                value={filteredData.paperSaved.toLocaleString()} 
                icon={Leaf} 
                colorClass="text-teal-600"
                bgClass="bg-teal-50"
                subtitle="Sheets saved via 2-up printing"
              />
            </div>

            {/* Charts Section */}
            <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
               <DashboardCharts data={filteredData} />
            </div>
            
            {/* Footer */}
            <div className="text-center py-8 border-t border-slate-200/60">
              <p className="text-sm text-slate-400">
                Data provided by Google Sheets API • <span className="font-medium text-eco-600">EcoPrint Analytics</span> v2.0
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;