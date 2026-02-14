import React, { useState, useEffect } from 'react';
import { Friend, ScheduledMessage, Frequency, DraftRequest } from './types';
import * as lineService from './services/mockLineService';
import { generateLineDraft } from './services/geminiService';
import Avatar from './components/Avatar';
import Button from './components/Button';

// --- ICONS ---
const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
  </svg>
);

const UserAddIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
  </svg>
);

const CalendarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const SparklesIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1V12a1 1 0 011-1zm7-9a4.5 4.5 0 100 9 4.5 4.5 0 000-9zm0 2a2.5 2.5 0 110 5 2.5 2.5 0 010-5z" clipRule="evenodd" />
  </svg>
);

// --- MODAL COMPONENT ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
}

const Modal = ({ isOpen, onClose, title, children }: ModalProps) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
            <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-fade-in-up">
                <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="p-6">{children}</div>
            </div>
        </div>
    );
};

// --- MAIN APP COMPONENT ---

export default function App() {
  const [view, setView] = useState<'login' | 'dashboard' | 'create'>('login');
  const [user, setUser] = useState<Friend | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [schedules, setSchedules] = useState<ScheduledMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // State for LIFF Initialization Status
  const [isLiffReady, setIsLiffReady] = useState(false);

  // Creation Wizard State
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [messageText, setMessageText] = useState('');
  const [frequency, setFrequency] = useState<Frequency>(Frequency.ONCE);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  
  // Contact Management State
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendIcon, setNewFriendIcon] = useState('');

  // AI State
  const [aiTopic, setAiTopic] = useState('');
  const [aiTone, setAiTone] = useState<DraftRequest['tone']>('casual');
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // Initialize Data
  useEffect(() => {
    const initApp = async () => {
        setIsLoading(true);
        
        // 1. Load Local Data
        setFriends(lineService.getStoredFriends());
        const savedSchedules = localStorage.getItem('lineflow_schedules');
        if (savedSchedules) {
            setSchedules(JSON.parse(savedSchedules));
        }

        // 2. Initialize LIFF
        const { success } = await lineService.initLiff();
        setIsLiffReady(success);
        
        // 3. Auto-login if already authenticated with LINE
        if (success && lineService.isLoggedIn()) {
            const profile = await lineService.fetchProfile();
            setUser(profile);
            setView('dashboard');
        }
        setIsLoading(false);
    };
    initApp();
  }, []);

  const handleLogin = async () => {
    // If LIFF is ready and configured, use Real LINE Login
    if (isLiffReady) {
        lineService.login();
        return;
    }
    
    // Otherwise, Fallback to Demo Login immediately
    // This provides a smooth experience if the developer hasn't set up the ID yet
    setIsLoading(true);
    try {
      const profile = await lineService.fetchProfile();
      setUser(profile);
      setView('dashboard');
    } catch (e) {
      alert('Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAiDraft = async () => {
    if (!aiTopic) return;
    setIsAiGenerating(true);
    try {
      const draft = await generateLineDraft({
        recipientName: selectedFriend?.displayName || '友達',
        topic: aiTopic,
        tone: aiTone
      });
      setMessageText(draft);
    } catch (e) {
      alert('AI generation failed');
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleSaveSchedule = () => {
    if (!selectedFriend || !messageText) return;

    const newSchedule: ScheduledMessage = {
      id: Date.now().toString(),
      friendId: selectedFriend.id,
      message: messageText,
      frequency,
      scheduledDate: frequency === Frequency.ONCE ? scheduledDate : undefined,
      scheduledTime,
      createdAt: Date.now(),
      active: true
    };

    const updatedSchedules = [...schedules, newSchedule];
    setSchedules(updatedSchedules);
    localStorage.setItem('lineflow_schedules', JSON.stringify(updatedSchedules));
    
    // Reset Form
    setSelectedFriend(null);
    setMessageText('');
    setFrequency(Frequency.ONCE);
    setScheduledDate('');
    setAiTopic('');
    
    setView('dashboard');
  };

  const handleDeleteSchedule = (id: string) => {
    const updated = schedules.filter(s => s.id !== id);
    setSchedules(updated);
    localStorage.setItem('lineflow_schedules', JSON.stringify(updated));
  };

  const handleAddFriend = () => {
    if (!newFriendName) return;
    const friend: Friend = {
        id: 'manual_' + Date.now(),
        displayName: newFriendName,
        avatarUrl: newFriendIcon || `https://ui-avatars.com/api/?name=${newFriendName}&background=random`,
        isManual: true
    };
    const updated = lineService.addFriend(friend);
    setFriends(updated);
    setShowAddFriend(false);
    setNewFriendName('');
    setNewFriendIcon('');
  };

  // --- VIEWS ---

  if (view === 'login') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f4f6] px-4">
        
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <div className="w-20 h-20 bg-[#06C755] rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-lg transform rotate-3">
            <svg viewBox="0 0 24 24" fill="white" className="w-12 h-12">
              <path d="M12 2C6.48 2 2 5.92 2 10.75c0 2.8 1.5 5.26 3.85 6.84-.13.52-.46 1.9-.53 2.15-.05.21.08.43.27.47.1.02.21-.01.29-.07.41-.27 2.27-1.49 3.09-2.06.33.09.68.14 1.03.14 5.52 0 10-3.92 10-8.75S17.52 2 12 2z"/>
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">LineFlow</h1>
          <p className="text-gray-500 mb-8">予約送信で、大切なつながりを自動化。</p>
          
          <Button 
            onClick={handleLogin} 
            isLoading={isLoading} 
            fullWidth 
            className="h-12 text-lg shadow-md"
          >
            {isLiffReady ? 'LINEでログイン' : 'アプリを開始する'}
          </Button>
          
          <div className="mt-6 text-xs text-gray-400">
             {isLiffReady ? (
                 <span className="flex items-center justify-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span> LINE連携可能
                 </span>
             ) : (
                 <span>※ デモモードで起動します</span>
             )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'create') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10 flex items-center justify-between">
            <button onClick={() => setView('dashboard')} className="text-gray-500 hover:text-gray-800">
                キャンセル
            </button>
            <h1 className="font-bold text-lg text-gray-800">新規予約作成</h1>
            <button 
                onClick={handleSaveSchedule}
                disabled={!selectedFriend || !messageText || (frequency === Frequency.ONCE && !scheduledDate)}
                className="font-bold text-[#06C755] disabled:opacity-30 disabled:cursor-not-allowed"
            >
                保存
            </button>
        </header>

        <main className="flex-1 p-4 max-w-2xl mx-auto w-full space-y-6">
            
            {/* Step 1: Recipient */}
            <section className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-4">
                     <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">送信先を選択</h2>
                     <button onClick={() => setShowAddFriend(true)} className="text-[#06C755] text-xs font-bold hover:underline">
                        + 連絡先を追加
                     </button>
                </div>
               
                <div className="grid grid-cols-4 gap-4">
                    {friends.map(friend => (
                        <div 
                            key={friend.id} 
                            onClick={() => setSelectedFriend(friend)}
                            className="flex flex-col items-center cursor-pointer group"
                        >
                            <Avatar 
                                src={friend.avatarUrl} 
                                alt={friend.displayName} 
                                selected={selectedFriend?.id === friend.id}
                                className="mb-2 group-hover:scale-105 transition-transform"
                            />
                            <span className={`text-xs text-center truncate w-full ${selectedFriend?.id === friend.id ? 'font-bold text-[#06C755]' : 'text-gray-600'}`}>
                                {friend.displayName}
                            </span>
                        </div>
                    ))}
                    <div 
                        onClick={() => setShowAddFriend(true)}
                        className="flex flex-col items-center cursor-pointer group"
                    >
                         <div className="w-12 h-12 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 group-hover:border-[#06C755] group-hover:text-[#06C755] transition-colors">
                            <PlusIcon />
                         </div>
                         <span className="text-xs text-gray-400 mt-2">追加</span>
                    </div>
                </div>
            </section>

            {/* Step 2: Message Content */}
            <section className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">メッセージ内容</h2>
                    <span className="text-xs bg-gradient-to-r from-blue-500 to-purple-500 text-white px-2 py-1 rounded-full flex items-center gap-1">
                        <SparklesIcon /> AI Assistant
                    </span>
                </div>

                {/* AI Input Area */}
                <div className="bg-blue-50 p-4 rounded-xl mb-4 border border-blue-100">
                    <div className="flex gap-2 mb-2">
                        <input 
                            type="text" 
                            placeholder="例: 誕生日のお祝い、飲み会の誘い..." 
                            className="flex-1 text-sm p-2 rounded border border-blue-200 focus:outline-none focus:border-blue-400"
                            value={aiTopic}
                            onChange={(e) => setAiTopic(e.target.value)}
                        />
                         <select 
                            className="text-sm p-2 rounded border border-blue-200 focus:outline-none focus:border-blue-400 bg-white"
                            value={aiTone}
                            onChange={(e) => setAiTone(e.target.value as any)}
                        >
                            <option value="casual">友達（タメ口）</option>
                            <option value="polite">丁寧語</option>
                            <option value="business">ビジネス</option>
                            <option value="romantic">恋人</option>
                        </select>
                    </div>
                    <Button 
                        size="sm" 
                        fullWidth 
                        variant="secondary"
                        onClick={handleAiDraft}
                        disabled={!aiTopic}
                        isLoading={isAiGenerating}
                        className="text-blue-600 border-blue-200 hover:bg-blue-100"
                    >
                         AIで下書きを作成
                    </Button>
                </div>

                <textarea 
                    className="w-full h-40 p-4 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#06C755] focus:border-transparent outline-none resize-none text-gray-800"
                    placeholder="メッセージを入力してください..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                />
            </section>

            {/* Step 3: Schedule */}
            <section className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">送信設定</h2>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">繰り返し頻度</label>
                        <select 
                            value={frequency}
                            onChange={(e) => setFrequency(e.target.value as Frequency)}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#06C755]"
                        >
                            {Object.values(Frequency).map((freq) => (
                                <option key={freq} value={freq}>{freq}</option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {frequency === Frequency.ONCE && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">日付</label>
                                <input 
                                    type="date" 
                                    value={scheduledDate}
                                    onChange={(e) => setScheduledDate(e.target.value)}
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#06C755]"
                                />
                            </div>
                        )}
                        <div className={frequency !== Frequency.ONCE ? 'col-span-2' : ''}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">時間</label>
                            <input 
                                type="time" 
                                value={scheduledTime}
                                onChange={(e) => setScheduledTime(e.target.value)}
                                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#06C755]"
                            />
                        </div>
                    </div>
                </div>
            </section>
        </main>

        {/* Add Friend Modal */}
        <Modal isOpen={showAddFriend} onClose={() => setShowAddFriend(false)} title="連絡先を追加">
            <div className="space-y-4">
                <div className="flex justify-center mb-4">
                     <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden border-2 border-gray-200">
                        {newFriendIcon ? (
                             <img src={newFriendIcon} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                             <UserAddIcon />
                        )}
                     </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">表示名 <span className="text-red-500">*</span></label>
                    <input 
                        type="text" 
                        value={newFriendName}
                        onChange={(e) => setNewFriendName(e.target.value)}
                        placeholder="山田 太郎"
                        className="w-full p-2 border rounded focus:ring-2 focus:ring-[#06C755] focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">アイコンURL (任意)</label>
                    <input 
                        type="text" 
                        value={newFriendIcon}
                        onChange={(e) => setNewFriendIcon(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="w-full p-2 border rounded focus:ring-2 focus:ring-[#06C755] focus:outline-none text-xs"
                    />
                </div>
                <Button onClick={handleAddFriend} fullWidth disabled={!newFriendName}>追加する</Button>
            </div>
        </Modal>
      </div>
    );
  }

  // View: Dashboard
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Dashboard Header */}
        <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center sticky top-0 z-10">
            <div className="flex items-center gap-3">
                 <div className="bg-[#06C755] p-2 rounded-xl">
                    <svg viewBox="0 0 24 24" fill="white" className="w-6 h-6">
                        <path d="M12 2C6.48 2 2 5.92 2 10.75c0 2.8 1.5 5.26 3.85 6.84-.13.52-.46 1.9-.53 2.15-.05.21.08.43.27.47.1.02.21-.01.29-.07.41-.27 2.27-1.49 3.09-2.06.33.09.68.14 1.03.14 5.52 0 10-3.92 10-8.75S17.52 2 12 2z"/>
                    </svg>
                 </div>
                 <h1 className="text-xl font-bold text-gray-800">LineFlow</h1>
            </div>
            <div className="flex items-center gap-3">
                {!isLiffReady && (
                  <span className="bg-orange-100 text-orange-600 text-xs px-2 py-1 rounded font-bold border border-orange-200">
                    DEMO MODE
                  </span>
                )}
                <span className="text-sm font-medium text-gray-600 hidden sm:block">{user?.displayName}</span>
                {user && <Avatar src={user.avatarUrl} alt="Me" size="sm" />}
            </div>
        </header>

        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">予約一覧</h2>
                    <p className="text-gray-500 text-sm mt-1">現在 {schedules.length} 件のメッセージが予約されています</p>
                </div>
                <Button onClick={() => setView('create')} className="shadow-lg shadow-green-100">
                    <PlusIcon /> <span className="ml-2">新規作成</span>
                </Button>
            </div>

            {schedules.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                        <CalendarIcon />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">予約メッセージはありません</h3>
                    <p className="text-gray-500 mb-6">新しいメッセージを作成して、大切な人への連絡を自動化しましょう。</p>
                    <Button variant="secondary" onClick={() => setView('create')}>
                        メッセージを作成する
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {schedules.map(schedule => {
                        const targetFriend = friends.find(f => f.id === schedule.friendId);
                        return (
                            <div key={schedule.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative group">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <Avatar src={targetFriend?.avatarUrl || ''} alt={targetFriend?.displayName || ''} size="md" />
                                        <div>
                                            <p className="font-bold text-gray-800">{targetFriend?.displayName || '不明なユーザー'}</p>
                                            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                                {schedule.frequency}
                                            </span>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => handleDeleteSchedule(schedule.id)}
                                        className="text-gray-300 hover:text-red-500 transition-colors p-1"
                                    >
                                        <TrashIcon />
                                    </button>
                                </div>
                                <div className="bg-gray-50 p-3 rounded-lg mb-4 text-sm text-gray-600 line-clamp-3 min-h-[4.5rem]">
                                    {schedule.message}
                                </div>
                                <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
                                    <div className="flex items-center gap-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                                        </svg>
                                        {schedule.frequency === Frequency.ONCE ? schedule.scheduledDate : '次回'}: {schedule.scheduledTime}
                                    </div>
                                    <span className={`w-2 h-2 rounded-full ${schedule.active ? 'bg-[#06C755]' : 'bg-gray-300'}`}></span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </main>
    </div>
  );
}