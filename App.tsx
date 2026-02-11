
import React, { useState, useEffect } from 'react';
import { Home, Search, PlusSquare, Heart, User as UserIcon, Send, MessageCircle, Bookmark, Settings, BarChart2, Tv, ShieldAlert } from 'lucide-react';
import { AppTab, Post, User, Screen, Story, Message } from './types';
import { MOCK_POSTS, MOCK_USERS, ADMIN_CREDENTIALS } from './constants';
import FeedView from './components/FeedView';
import ExploreView from './components/ExploreView';
import ProfileView from './components/ProfileView';
import CreatePostView from './components/CreatePostView';
import SplashScreen from './components/SplashScreen';
import LoginView from './components/LoginView';
import EditProfileView from './components/EditProfileView';
import NotificationView from './components/NotificationView';
import StoryModal from './components/StoryModal';
import DMView from './components/DMView';
import ReelsView from './components/ReelsView';
import SettingsView from './components/SettingsView';
import ProfessionalDashboard from './components/ProfessionalDashboard';
import AdminUsersView from './components/AdminUsersView';
import { rankPosts } from './services/feedIntelligence';

const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('auth');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [isLoading, setIsLoading] = useState(true);
  
  // Lista centralizada e sincronizada de usuários
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('jp_users_v3');
      if (saved) {
        const parsed: User[] = JSON.parse(saved);
        // Garantir que os administradores e mocks essenciais nunca sumam mesmo se o cache limpar parcialmente
        const merged = [...parsed];
        MOCK_USERS.forEach(mock => {
          if (!merged.find(u => u.id === mock.id)) merged.push(mock);
        });
        return merged;
      }
      return MOCK_USERS;
    } catch { return MOCK_USERS; }
  });

  const [posts, setPosts] = useState<Post[]>(() => {
    try {
      const saved = localStorage.getItem('jp_posts_v3');
      return saved ? JSON.parse(saved) : MOCK_POSTS;
    } catch { return MOCK_POSTS; }
  });

  const [stories, setStories] = useState<Story[]>(() => {
    try {
      const saved = localStorage.getItem('jp_stories_v3');
      if (!saved) return [];
      const parsed: Story[] = JSON.parse(saved);
      const now = Date.now();
      return parsed.filter(s => now - s.timestamp < 24 * 60 * 60 * 1000);
    } catch { return []; }
  });

  const [dmMessages, setDmMessages] = useState<Record<string, Message[]>>(() => {
    try {
      const saved = localStorage.getItem('jp_dms_v3');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });

  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('jp_saved_ids_v3');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [followingIds, setFollowingIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('jp_following_ids_v3');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('jp_theme') === 'dark';
  });

  // Efeito de persistência unificada
  useEffect(() => {
    localStorage.setItem('jp_users_v3', JSON.stringify(users));
    if (currentUser) {
      localStorage.setItem('jp_current_user_v3', JSON.stringify(currentUser));
    }
  }, [users, currentUser]);

  useEffect(() => { localStorage.setItem('jp_posts_v3', JSON.stringify(posts)); }, [posts]);
  useEffect(() => { localStorage.setItem('jp_stories_v3', JSON.stringify(stories)); }, [stories]);
  useEffect(() => { localStorage.setItem('jp_dms_v3', JSON.stringify(dmMessages)); }, [dmMessages]);
  useEffect(() => { localStorage.setItem('jp_saved_ids_v3', JSON.stringify(savedPostIds)); }, [savedPostIds]);
  useEffect(() => { localStorage.setItem('jp_following_ids_v3', JSON.stringify(followingIds)); }, [followingIds]);

  // Carregamento inicial e auto-login
  useEffect(() => {
    const savedUser = localStorage.getItem('jp_current_user_v3');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        // Sempre buscar a versão mais recente do usuário na lista global
        const latestUser = users.find(u => u.id === parsed.id) || parsed;
        setCurrentUser(latestUser);
        setScreen('main');
      } catch {
        localStorage.removeItem('jp_current_user_v3');
      }
    }
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []); // Só no mount

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('jp_theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('jp_theme', 'light');
    }
  }, [isDarkMode]);

  if (isLoading) return <SplashScreen />;

  const handleLogin = (identifier: string, pass: string) => {
    const idLower = identifier.trim().toLowerCase();
    
    // Busca na lista de usuários (locais + mocks)
    const foundUser = users.find(u => 
      u.email.toLowerCase() === idLower || 
      u.username.toLowerCase() === idLower
    );

    if (!foundUser) {
      alert("ERRO: USUÁRIO NÃO ENCONTRADO NO JPVANO.");
      return;
    }

    if (foundUser.password !== pass) {
      alert("ERRO: SENHA INCORRETA PARA ESTE USUÁRIO.");
      return;
    }

    setCurrentUser(foundUser);
    setScreen('main');
  };

  const handleRegister = (name: string, username: string, email: string, pass: string) => {
    const uName = username.trim().toLowerCase();
    const uEmail = email.trim().toLowerCase();

    // Verificação de duplicatas
    if (users.some(u => u.username === uName || u.email === uEmail)) {
      alert("ESTE USUÁRIO OU EMAIL JÁ ESTÁ CADASTRADO.");
      return;
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      username: uName,
      displayName: name.toUpperCase(),
      email: uEmail,
      password: pass,
      avatar: `https://picsum.photos/seed/${uName}/200`,
      bio: 'ESTOU NOVO POR AQUI. CONECTE-SE COMIGO!',
      followersCount: 0,
      followingCount: 0,
      isVerified: false,
      accountType: 'personal',
      isProfessional: false
    };

    setUsers(prev => [...prev, newUser]);
    setCurrentUser(newUser);
    setScreen('main');
  };

  const handleLogout = () => {
    localStorage.removeItem('jp_current_user_v3');
    setCurrentUser(null);
    setScreen('auth');
    setActiveTab('feed');
  };

  const handleSendMessage = (recipientId: string, text: string) => {
    if (!currentUser) return;
    const chatKey = [currentUser.id, recipientId].sort().join('_');
    const newMessage: Message = {
      id: `m-${Date.now()}`,
      senderId: currentUser.id,
      text,
      timestamp: 'Agora',
      type: 'text'
    };
    setDmMessages(prev => ({
      ...prev,
      [chatKey]: [newMessage, ...(prev[chatKey] || [])]
    }));
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === 'admin') return alert("VOCÊ NÃO PODE EXCLUIR O ADMINISTRADOR RAIZ.");
    if (!confirm("CONFIRMA A EXCLUSÃO PERMANENTE DESTE USUÁRIO?")) return;
    setUsers(prev => prev.filter(u => u.id !== userId));
  };

  const handleLike = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const hasLiked = !p.hasLiked;
        return { ...p, hasLiked, likesCount: hasLiked ? p.likesCount + 1 : p.likesCount - 1 };
      }
      return p;
    }));
  };

  const handleComment = (postId: string, text: string) => {
    if (!text.trim() || !currentUser) return;
    const newComment = {
      id: `c-${Date.now()}`,
      userId: currentUser.id,
      username: currentUser.username,
      text: text,
      timestamp: 'Agora',
      likesCount: 0
    };
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p));
  };

  const handleToggleSave = (postId: string) => {
    setSavedPostIds(prev => prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]);
  };

  const handleUpdatePost = (updatedPost: Post) => {
    setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p));
  };

  const handleCreateContent = (content: Post | Story) => {
    if ('caption' in content) setPosts([content as Post, ...posts]);
    else setStories([content as Story, ...stories]);
    setActiveTab('feed');
  };

  const rankedPosts = rankPosts(posts, {});

  const renderContent = () => {
    if (screen === 'settings') return (
      <SettingsView 
        onBack={() => setScreen('main')} 
        onToggleTheme={() => setIsDarkMode(!isDarkMode)} 
        isDarkMode={isDarkMode} 
        onLogout={handleLogout}
        isAdmin={currentUser?.isAdmin}
        onOpenAdminPanel={() => setScreen('admin_users')}
      />
    );
    if (screen === 'professional_dashboard') return <ProfessionalDashboard onBack={() => setScreen('main')} />;
    if (screen === 'admin_users') return <AdminUsersView users={users} onBack={() => setScreen('settings')} onDeleteUser={handleDeleteUser} />;

    switch (activeTab) {
      case 'feed':
        return <FeedView 
          posts={rankedPosts.filter(p => !p.isArchived)} 
          stories={stories}
          currentUserId={currentUser?.id}
          savedPostIds={savedPostIds}
          onProfileClick={(id) => { setSelectedProfileId(id); setScreen('userProfile'); }} 
          onStoryClick={(id) => setActiveStoryId(id)}
          onDeletePost={(id) => setPosts(prev => prev.filter(p => p.id !== id))}
          onToggleSave={handleToggleSave}
          onUpdatePost={handleUpdatePost}
          onLike={handleLike}
          onComment={handleComment}
        />;
      case 'explore': 
        return <ExploreView 
          users={users} 
          onProfileClick={(id) => { setSelectedProfileId(id); setScreen('userProfile'); }} 
        />;
      case 'create': return <CreatePostView onCreated={handleCreateContent} currentUser={currentUser!} />;
      case 'reels': return <ReelsView posts={posts.filter(p => p.mediaType === 'video')} onLike={handleLike} onComment={handleComment} />;
      case 'activity': return <NotificationView />;
      case 'profile':
        if (isEditingProfile) return (
          <EditProfileView 
            user={currentUser!} 
            onSave={(updated) => {
              setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
              setCurrentUser(updated);
              setIsEditingProfile(false);
            }} 
            onCancel={() => setIsEditingProfile(false)} 
          />
        );
        return <ProfileView 
          user={currentUser!} 
          posts={posts.filter(p => p.userId === currentUser?.id)} 
          savedPosts={posts.filter(p => savedPostIds.includes(p.id))}
          isOwnProfile 
          onEditClick={() => setIsEditingProfile(true)}
          onSettingsClick={() => setScreen('settings')}
          onDashboardClick={() => setScreen('professional_dashboard')}
        />;
      case 'dm': 
        return <DMView 
          currentUser={currentUser!}
          messages={dmMessages} 
          users={users}
          onSendMessage={handleSendMessage} 
          onBack={() => setActiveTab('feed')} 
        />;
      default: return null;
    }
  };

  if (screen === 'auth') return <LoginView onLogin={handleLogin} onRegister={handleRegister} />;

  return (
    <div className={`flex flex-col h-screen max-w-md mx-auto bg-white relative overflow-hidden border-x-[4px] border-black ${isDarkMode ? 'dark-mode' : ''}`}>
      {screen === 'userProfile' && (
        <div className="flex flex-col h-full animate-in slide-in-from-right duration-300 absolute inset-0 bg-white z-[60]">
          <header className="flex items-center p-6 border-b-[4px] border-black bg-white">
            <button onClick={() => setScreen('main')} className="text-black font-black text-[10px] uppercase border-[3px] border-black px-4 py-2 active:bg-gray-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">Voltar</button>
            <h1 className="flex-1 text-center font-black uppercase text-xs tracking-widest ml-4">EXPLORAR PERFIL</h1>
            <div className="w-20"></div>
          </header>
          <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
            <ProfileView 
              user={users.find(u => u.id === selectedProfileId) || MOCK_USERS[0]} 
              posts={posts.filter(p => p.userId === selectedProfileId)} 
              isOwnProfile={false}
              isFollowing={followingIds.includes(selectedProfileId || '')}
              onFollowToggle={() => setFollowingIds(prev => prev.includes(selectedProfileId!) ? prev.filter(id => id !== selectedProfileId) : [...prev, selectedProfileId!])}
            />
          </div>
        </div>
      )}

      {screen === 'main' && activeTab !== 'reels' && activeTab !== 'dm' && (
        <header className="flex items-center justify-between px-6 py-6 border-b-[4px] border-black bg-white sticky top-0 z-40">
          <h1 className="text-3xl font-black tracking-tighter text-black uppercase italic select-none">JP</h1>
          <div className="flex items-center space-x-6">
            {currentUser?.isAdmin && (
              <button onClick={() => setScreen('admin_users')} className="p-1 border-[3px] border-black bg-black text-white rounded-none active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]">
                <ShieldAlert className="w-6 h-6" />
              </button>
            )}
            <button onClick={() => setScreen('professional_dashboard')}><BarChart2 className="w-7 h-7" /></button>
            <button onClick={() => setActiveTab('dm')} className="relative">
              <MessageCircle className="w-7 h-7" />
              <span className="absolute -top-1 -right-1 bg-red-600 w-3 h-3 rounded-full border-[2px] border-white"></span>
            </button>
          </div>
        </header>
      )}

      <main className="flex-1 overflow-y-auto no-scrollbar pb-16">
        {renderContent()}
      </main>

      {screen === 'main' && (
        <nav className="flex items-center justify-around py-5 bg-white border-t-[4px] border-black sticky bottom-0 z-50">
          <button onClick={() => setActiveTab('feed')} className={activeTab === 'feed' ? 'text-black scale-125' : 'text-gray-300'}><Home fill={activeTab === 'feed' ? 'currentColor' : 'none'} strokeWidth={3} /></button>
          <button onClick={() => setActiveTab('explore')} className={activeTab === 'explore' ? 'text-black scale-125' : 'text-gray-300'}><Search strokeWidth={4} /></button>
          <button onClick={() => setActiveTab('create')} className={activeTab === 'create' ? 'text-black scale-125' : 'text-gray-300'}><PlusSquare strokeWidth={4} /></button>
          <button onClick={() => setActiveTab('reels')} className={activeTab === 'reels' ? 'text-black scale-125' : 'text-gray-300'}><Tv strokeWidth={4} /></button>
          <button onClick={() => setActiveTab('profile')} className={activeTab === 'profile' ? 'text-black' : 'text-gray-300'}>
            <div className={`w-9 h-9 rounded-full overflow-hidden border-[4px] transition-all ${activeTab === 'profile' ? 'border-black scale-110' : 'border-transparent'}`}>
              <img src={currentUser?.avatar} className="w-full h-full object-cover" />
            </div>
          </button>
        </nav>
      )}

      {activeStoryId && <StoryModal storyId={activeStoryId} stories={stories} onClose={() => setActiveStoryId(null)} />}
    </div>
  );
};

export default App;
