import { useState, useEffect, useMemo } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { useSnapshotValidation, useSnapshotStrategies, useSnapshotValidations } from './hooks/useSnapshotValidation';
import { STRATEGY_TEMPLATES } from './templates';
import type { Strategy, Validation } from './templates';
import { 
  CheckCircle2, 
  Wallet, 
  ShieldCheck, 
  Coins, 
  Loader2, 
  Trash2,
  Play,
  Zap,
  Lock,
  Search,
  ChevronDown,
  UserCheck
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function JsonEditor({ 
  name,
  params, 
  onChange, 
  helperText
}: { 
  name: string;
  params: Record<string, any>; 
  onChange: (name: string, params: any) => void; 
  onDelete?: () => void;
  titleIcon?: any;
  helperText?: string;
}) {
  const [jsonText, setJsonText] = useState(JSON.stringify(params, null, 2));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setJsonText(JSON.stringify(params, null, 2));
  }, [params]);

  const handleJsonChange = (text: string) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      setError(null);
      onChange(name, parsed);
    } catch (e) {
      setError('Invalid JSON');
    }
  };

  return (
    <div className="space-y-2">
      {helperText && (
        <p className="text-[10px] text-[#808080] font-medium uppercase tracking-wider pl-1">{helperText}</p>
      )}
      <div className="relative group">
        <textarea 
          value={jsonText}
          onChange={(e) => handleJsonChange(e.target.value)}
          className={cn(
            "w-full h-40 font-mono text-xs p-4 rounded-xl border bg-white outline-none transition-all resize-none",
            error ? "border-red-500 ring-1 ring-red-100" : "border-[#e0e0e0] focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100"
          )}
          spellCheck={false}
        />
        {error && <span className="absolute bottom-3 right-4 text-[10px] text-red-500 font-bold bg-red-50 px-2 py-0.5 rounded-md border border-red-100">{error}</span>}
      </div>
    </div>
  );
}

function SearchableDropdown({ 
  items, 
  onSelect, 
  placeholder,
  label,
  isLoading = false,
  className,
  buttonClassName
}: { 
  items: string[], 
  onSelect: (name: string) => void, 
  placeholder: string,
  label: string,
  isLoading?: boolean,
  className?: string,
  buttonClassName?: string
}) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return items.filter(item => 
      item.toLowerCase().includes(search.toLowerCase())
    ).slice(0, 100); 
  }, [items, search]);

  // Handle click outside to close
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = () => setIsOpen(false);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [isOpen]);

  return (
    <div className={cn("relative", className)} onClick={(e) => e.stopPropagation()}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between w-full px-4 py-2 bg-[#f5f5f5] hover:bg-[#eeeeee] border border-transparent rounded-full text-sm font-semibold text-[#212121] transition-all",
          buttonClassName
        )}
      >
        <span className="truncate mr-2 text-left">{label}</span>
        {isLoading ? (
          <Loader2 size={16} className="animate-spin text-[#808080]" />
        ) : (
          <ChevronDown size={16} className={cn("transition-transform flex-shrink-0 text-[#808080]", isOpen && "rotate-180")} />
        )}
      </button>
      
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-[#e0e0e0] rounded-2xl shadow-xl z-50 max-h-[400px] w-full min-w-[240px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100">
          <div className="p-3 border-b border-[#f5f5f5] bg-white sticky top-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#bdbdbd]" size={14} />
              <input 
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#f5f5f5] border-none rounded-xl focus:ring-1 focus:ring-indigo-100 outline-none"
                placeholder={placeholder}
              />
            </div>
          </div>
          <div className="overflow-y-auto py-2">
            {filteredItems.map(name => (
              <button 
                key={name}
                onClick={() => {
                  onSelect(name);
                  setIsOpen(false);
                  setSearch('');
                }}
                className="w-full text-left px-4 py-2.5 text-sm hover:bg-[#f5f5f5] transition-colors font-semibold text-[#212121]"
              >
                {name}
              </button>
            ))}
            {filteredItems.length === 0 && (
              <div className="px-4 py-8 text-center text-[#bdbdbd] text-xs font-medium uppercase tracking-widest">No results</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  // State for active tab in sidebar
  const [activeTab, setActiveTab] = useState<'strategies' | 'validation'>('strategies');

  // 1. Voting Strategies State
  const [votingStrategies, setVotingStrategies] = useState<Strategy[]>([]);

  // 2. Voting Validation State
  const [selectedValidationType, setSelectedValidationType] = useState<string>('anyone');
  const [validationParams, setValidationParams] = useState<Record<string, any>>({});
  const [basicValidationStrategies, setBasicValidationStrategies] = useState<Strategy[]>([]);
  const [basicMinScore, setBasicMinScore] = useState(1);

  const [space, setSpace] = useState('');

  const { data: allStrategies, isLoading: loadingStrategies } = useSnapshotStrategies();
  const { data: allValidations, isLoading: loadingValidations } = useSnapshotValidations();

  const strategyNames = useMemo(() => {
    if (!allStrategies) return Object.keys(STRATEGY_TEMPLATES);
    const apiNames = Object.keys(allStrategies);
    const templateNames = Object.keys(STRATEGY_TEMPLATES);
    return Array.from(new Set([...templateNames, ...apiNames])).sort();
  }, [allStrategies]);

  const validationTypes = useMemo(() => {
    const core = ['anyone', 'basic', 'passport-gated'];
    if (!allValidations) return core;
    const apiNames = Object.keys(allValidations).filter(v => v !== 'basic' && v !== 'passport-gated');
    return [...core, ...apiNames].sort();
  }, [allValidations]);

  const { 
    validate,
    data, 
    loading
  } = useSnapshotValidation();

  const handleCheck = () => {
    if (!address) return;
    
    let validation: Validation | null = null;
    
    if (selectedValidationType === 'anyone') {
      validation = null;
    } else if (selectedValidationType === 'basic') {
      validation = {
        name: 'basic',
        params: {
          strategies: basicValidationStrategies,
          minScore: basicMinScore
        }
      };
    } else {
      validation = {
        name: selectedValidationType,
        params: validationParams
      };
    }

    validate({
      address,
      validation,
      strategies: votingStrategies,
      space
    });
  };

  const addVotingStrategy = (name: string) => {
    const template = STRATEGY_TEMPLATES[name];
    const params = template?.params || allStrategies?.[name]?.examples?.[0]?.strategy?.params || {};
    setVotingStrategies([...votingStrategies, { name, params }]);
  };

  const addBasicValidationStrategy = (name: string) => {
    const template = STRATEGY_TEMPLATES[name];
    const params = template?.params || allStrategies?.[name]?.examples?.[0]?.strategy?.params || {};
    setBasicValidationStrategies([...basicValidationStrategies, { name, params }]);
  };

  const selectValidationType = (type: string) => {
    setSelectedValidationType(type);
    if (type === 'anyone') {
      setValidationParams({});
    } else if (type === 'basic') {
      // Removed auto-adding of default strategies
    } else {
      const example = allValidations?.[type]?.examples?.[0]?.validation?.params || {};
      setValidationParams(example);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#212121] font-sans flex flex-col">
      {/* Top Header */}
      <header className="h-[72px] border-b border-[#e0e0e0] flex items-center justify-between px-6 sticky top-0 bg-white z-30">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Zap size={20} fill="currentColor" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Playground</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <Search size={16} className="text-[#808080]" />
            </div>
            <input 
              value={space}
              onChange={(e) => setSpace(e.target.value)}
              className="pl-10 pr-4 py-2 bg-[#f5f5f5] border-none rounded-full text-sm w-64 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
              placeholder="Space name (e.g. yam.eth)"
            />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside className="w-[240px] border-r border-[#e0e0e0] flex-shrink-0 bg-white pt-6 hidden lg:block">
          <nav className="px-4 space-y-1">
            <button 
              onClick={() => setActiveTab('strategies')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                activeTab === 'strategies' ? "bg-indigo-50 text-indigo-600" : "text-[#808080] hover:bg-[#f5f5f5]"
              )}
            >
              <Coins size={18} />
              Voting strategies
            </button>
            <button 
              onClick={() => setActiveTab('validation')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                activeTab === 'validation' ? "bg-indigo-50 text-indigo-600" : "text-[#808080] hover:bg-[#f5f5f5]"
              )}
            >
              <ShieldCheck size={18} />
              Voting validation
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-white flex justify-center">
          <div className="w-full max-w-[1012px] px-6 py-10">
            {/* Page Header */}
            <header className="mb-8">
              <h2 className="text-2xl font-bold mb-1">
                {activeTab === 'strategies' ? 'Voting strategies' : 'Voting validation'}
              </h2>
              <p className="text-[#808080] text-sm leading-relaxed">
                {activeTab === 'strategies' 
                  ? "Voting strategies are sets of conditions used to calculate user's voting power."
                  : "Define who is eligible to vote in your space."}
              </p>
            </header>

            <div className="flex flex-col lg:flex-row gap-8 items-start">
              {/* Left Column: Editor */}
              <div className="flex-1 min-w-0">
                {activeTab === 'strategies' ? (
                  <section className="space-y-6">
                    <div className="flex items-center justify-between border-b border-[#e0e0e0] pb-4">
                      <h3 className="text-xs font-bold text-[#808080] uppercase tracking-wider">Strategies</h3>
                      <SearchableDropdown 
                        items={strategyNames} 
                        onSelect={addVotingStrategy}
                        label="Add Strategy"
                        placeholder="Search strategies..."
                        isLoading={loadingStrategies}
                        className="w-48"
                      />
                    </div>

                    <div className="space-y-4">
                      {votingStrategies.map((strategy, idx) => (
                        <div key={idx} className="border border-[#e0e0e0] rounded-xl overflow-hidden shadow-sm hover:border-[#bdbdbd] transition-all">
                          <div className="bg-[#f5f5f5] px-4 py-3 flex items-center justify-between border-b border-[#e0e0e0]">
                            <div className="flex items-center gap-2">
                              <Zap size={14} className="text-indigo-600" />
                              <span className="font-bold text-sm uppercase tracking-tight">{strategy.name}</span>
                            </div>
                            <button 
                              onClick={() => setVotingStrategies(votingStrategies.filter((_, i) => i !== idx))}
                              className="text-[#808080] hover:text-red-500 transition-colors p-1"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                          <div className="p-4">
                            <JsonEditor 
                              name={strategy.name}
                              params={strategy.params}
                              onChange={(name, params) => {
                                const updated = [...votingStrategies];
                                updated[idx] = { name, params };
                                setVotingStrategies(updated);
                              }}
                            />
                          </div>
                        </div>
                      ))}
                      {votingStrategies.length === 0 && (
                        <div className="py-20 border-2 border-dashed border-[#f5f5f5] rounded-2xl flex flex-col items-center justify-center text-[#808080] bg-[#fafafa]">
                          <Coins size={32} className="mb-4 opacity-20" />
                          <p className="text-sm font-medium">Add a voting strategy to see user weight</p>
                        </div>
                      )}
                    </div>
                  </section>
                ) : (
                  <section className="space-y-6">
                    <div className="bg-[#f5f5f5] p-6 rounded-2xl border border-[#e0e0e0]">
                      <div className="flex flex-col gap-6">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-[#808080] uppercase tracking-wider">Validation Type</label>
                          <SearchableDropdown 
                            items={validationTypes} 
                            onSelect={selectValidationType}
                            label={selectedValidationType}
                            placeholder="Select validation type..."
                            isLoading={loadingValidations}
                            className="w-48"
                            buttonClassName="bg-white border-[#e0e0e0]"
                          />
                        </div>

                        {selectedValidationType === 'basic' && (
                          <div className="pt-6 border-t border-[#e0e0e0] space-y-6">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-[#808080] uppercase tracking-wider">Minimum Score</label>
                              <input 
                                type="number"
                                value={basicMinScore}
                                onChange={(e) => setBasicMinScore(Number(e.target.value))}
                                className="w-32 px-4 py-2 bg-white border border-[#e0e0e0] rounded-full text-sm font-semibold focus:ring-1 focus:ring-indigo-500 outline-none text-center"
                              />
                            </div>

                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-[#808080] uppercase tracking-wider">Validation Strategies</label>
                                <SearchableDropdown 
                                  items={strategyNames} 
                                  onSelect={addBasicValidationStrategy}
                                  label="Add Strategy"
                                  placeholder="Search strategies..."
                                  isLoading={loadingStrategies}
                                  className="w-48"
                                  buttonClassName="bg-white border-[#e0e0e0]"
                                />
                              </div>
                              <div className="space-y-4">
                                {basicValidationStrategies.map((strategy, idx) => (
                                  <div key={idx} className="border border-[#e0e0e0] rounded-xl overflow-hidden shadow-sm bg-white hover:border-[#bdbdbd] transition-all">
                                    <div className="bg-[#f5f5f5] px-4 py-3 flex items-center justify-between border-b border-[#e0e0e0]">
                                      <div className="flex items-center gap-2">
                                        <Zap size={14} className="text-indigo-600" />
                                        <span className="font-bold text-sm uppercase tracking-tight">{strategy.name}</span>
                                      </div>
                                      <button 
                                        onClick={() => setBasicValidationStrategies(basicValidationStrategies.filter((_, i) => i !== idx))}
                                        className="text-[#808080] hover:text-red-500 transition-colors p-1"
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    </div>
                                    <div className="p-4">
                                      <JsonEditor 
                                        name={strategy.name}
                                        params={strategy.params}
                                        onChange={(name, params) => {
                                          const updated = [...basicValidationStrategies];
                                          updated[idx] = { name, params };
                                          setBasicValidationStrategies(updated);
                                        }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedValidationType !== 'anyone' && selectedValidationType !== 'basic' && (
                          <div className="pt-6 border-t border-[#e0e0e0]">
                            <div className="border border-[#e0e0e0] rounded-xl overflow-hidden shadow-sm bg-white hover:border-[#bdbdbd] transition-all">
                              <div className="bg-[#f5f5f5] px-4 py-3 flex items-center justify-between border-b border-[#e0e0e0]">
                                <div className="flex items-center gap-2">
                                  <Lock size={14} className="text-indigo-600" />
                                  <span className="font-bold text-sm uppercase tracking-tight">{selectedValidationType}</span>
                                </div>
                              </div>
                              <div className="p-4">
                                <JsonEditor 
                                  name={selectedValidationType}
                                  params={validationParams}
                                  onChange={(_, params) => setValidationParams(params)}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedValidationType === 'anyone' && (
                          <div className="py-12 text-center">
                            <UserCheck size={48} className="mx-auto text-green-500 mb-4 opacity-50" />
                            <h4 className="font-bold text-lg mb-1">Open Governance</h4>
                            <p className="text-sm text-[#808080]">Everyone is eligible to vote without restrictions.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Results */}
              <div className="lg:w-[320px] flex-shrink-0">
                <div className="sticky top-[104px] space-y-6">
                {!isConnected ? (
                  <div className="border border-[#e0e0e0] rounded-3xl p-8 text-center bg-white shadow-sm">
                    <div className="w-16 h-16 bg-[#f5f5f5] rounded-full flex items-center justify-center mx-auto mb-6">
                      <Wallet size={32} className="text-[#bdbdbd]" />
                    </div>
                    <h3 className="text-xl font-bold mb-3 leading-tight">Connect your wallet</h3>
                    <p className="text-[#808080] text-sm mb-8 leading-relaxed">Connect your wallet to simulate governance rules.</p>
                    <button 
                      onClick={() => connect({ connector: injected() })}
                      className="w-full py-3 bg-indigo-600 text-white rounded-full font-bold hover:bg-indigo-700 transition-all shadow-md"
                    >
                      Connect Wallet
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2 px-2">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                        <span className="text-[10px] font-bold text-[#808080] uppercase tracking-widest">
                          {address?.slice(0, 6)}...{address?.slice(-4)}
                        </span>
                      </div>
                      <button 
                        onClick={() => disconnect()}
                        className="text-[10px] font-bold text-[#808080] hover:text-red-500 uppercase tracking-widest transition-colors"
                      >
                        Disconnect
                      </button>
                    </div>
                    <div className={cn(
                      "border border-[#e0e0e0] rounded-3xl p-8 bg-white shadow-sm transition-all relative overflow-hidden",
                      data?.isValid ? "ring-2 ring-green-500 ring-offset-2" : ""
                    )}>
                      {loading && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10">
                          <Loader2 size={32} className="animate-spin text-indigo-600" />
                        </div>
                      )}

                      <div className="flex flex-col items-center text-center">
                        <div className={cn(
                          "w-16 h-16 rounded-full flex items-center justify-center mb-6",
                          !data ? "bg-[#f5f5f5] text-[#bdbdbd]" :
                          data.isValid ? "bg-green-100 text-green-600" : "bg-red-50 text-red-500"
                        )}>
                          {data?.isValid ? <CheckCircle2 size={32} /> : <Lock size={32} />}
                        </div>
                        
                        <h3 className="text-2xl font-black mb-2">
                          {!data ? "Pending Check" : data.isValid ? "Eligible" : "Ineligible"}
                        </h3>
                        
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold text-[#808080] uppercase tracking-widest">Voting Power</p>
                          <p className="text-3xl font-black text-indigo-600">
                            {data?.totalScore.toFixed(2) || "0.00"}
                          </p>
                        </div>
                      </div>

                      {data && (
                        <div className="mt-8 pt-8 border-t border-[#f5f5f5] space-y-4">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-[#808080] uppercase tracking-wider">Validation</span>
                            <span className={cn("font-black", data.isValid ? "text-green-600" : "text-red-500")}>
                              {data.isValid ? "PASSED" : "FAILED"}
                            </span>
                          </div>
                          
                          {votingStrategies.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-[#808080] uppercase tracking-widest">Breakdown</p>
                              {votingStrategies.map((s, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs">
                                  <span className="text-[#616161] font-semibold truncate max-w-[120px]">{s.name}</span>
                                  <span className="font-mono font-bold text-indigo-600">
                                    {data.scores[idx]?.toFixed(2) || "0.00"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={handleCheck}
                      disabled={loading}
                      className="w-full py-4 bg-indigo-600 text-white rounded-full font-bold hover:bg-indigo-700 shadow-lg active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                      {loading ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} fill="currentColor" />}
                      Check Eligibility
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
  );
}

export default App;
