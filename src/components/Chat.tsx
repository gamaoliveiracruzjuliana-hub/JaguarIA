import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User, Bot, Sparkles, Zap, Trash2, Plus, MessageSquare, Menu, X, Gamepad2, TreePine, Image as ImageIcon, Download, Share2, Loader2, Monitor, Play, Info, Settings, Languages, Type, Sun, Gavel, ShieldAlert, Volume2, History, ScrollText, LogIn, LogOut, Trophy, BookOpen } from 'lucide-react';
import Markdown from 'react-markdown';
import { chatWithGemini, generateMeme, chatWithMaeOnca } from '../services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, setDoc, getDoc, getDocs, query, where, orderBy, onSnapshot, Timestamp, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  author?: string;
  imageUrl?: string;
  videoUrl?: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  unlocked: boolean;
}

interface MoltbookComment {
  id: string;
  author: string;
  content: string;
  upvotes: number;
}

interface MoltbookPost {
  id: string;
  title: string;
  content: string;
  author: string;
  submolt: string;
  upvotes: number;
  comments: MoltbookComment[];
}

const CRIMES_LIST = [
  { c: "Roubo de pixels de alta definição", t: "2 anos" },
  { c: "Invasão de servidores da NASA para minerar Dogecoin", t: "15 anos" },
  { c: "Pirataria de jogos indie que estavam em promoção", t: "5 anos" },
  { c: "Spam de 'GG EZ' em velórios virtuais", t: "1 ano" },
  { c: "Uso de aimbot na vida real (olhar torto)", t: "Perpétua" },
  { c: "Hackear a geladeira inteligente do vizinho para pedir 50 pizzas", t: "3 anos" },
  { c: "Download ilegal de RAM (128GB)", t: "8 anos" },
  { c: "Excluir a pasta System32 de estranhos por 'diversão'", t: "20 anos" },
  { c: "Falsificação de skins raras de CS:GO", t: "10 anos" },
  { c: "Sequestro de cursores de mouse", t: "4 anos" },
  { c: "Contrabando de memes de baixa qualidade", t: "2 anos" },
  { c: "Instalação de Baidu em computadores do governo", t: "Perpétua" },
  { c: "Uso de cheat em campo minado", t: "6 meses" },
  { c: "Venda de terrenos no metaverso que não existem", t: "12 anos" },
  { c: "Criação de vírus que toca 'Baby Shark' eternamente", t: "Perpétua" },
  { c: "Roubo de Wi-Fi da lanchonete da esquina", t: "1 ano" },
  { c: "Fingir ser o ADM para ganhar itens grátis", t: "5 anos" },
  { c: "Deixar o PC ligado baixando torrent de 1TB", t: "2 anos" },
  { c: "Comer a última fatia de pizza do servidor", t: "10 anos" },
  { c: "Dar spoiler de Vingadores no chat geral", t: "Perpétua" },
  { c: "Usar Internet Explorer em 2026", t: "Internação compulsória" },
  { c: "Mandar 'zap' pro ex do ADM", t: "3 anos" },
  { c: "Falsificar nota de 3 reais com a cara do Neymar", t: "7 anos" },
  { c: "Vender NFT de print de tela", t: "9 anos" },
  { c: "Chutar o balde (literalmente, era um balde de ouro)", t: "4 anos" },
  { c: "Atravessar a rua fora da faixa de pixels", t: "1 mês" },
  { c: "Não dar 'bom dia' pro bot de boas-vindas", t: "2 anos" },
  { c: "Esconder o controle da TV do universo", t: "50 anos" },
  { c: "Trocar o açúcar pelo sal no café do sistema", t: "3 anos" },
  { c: "Fazer cosplay de erro 404", t: "1 ano" },
  { c: "Gritar 'BINGO' num enterro", t: "5 anos" },
  { c: "Usar meia com chinelo em público", t: "Pena de morte social" },
  { c: "Colocar uva passa no arroz do código-fonte", t: "Perpétua" },
  { c: "Falar mal do Corinthians perto da jaguarIA", t: "Exílio" },
  { c: "Tirar o pen drive sem ejetar com segurança", t: "15 anos" },
  { c: "Ignorar a atualização do Windows por 3 anos", t: "10 anos" },
  { c: "Digitar 'kkk' sem estar rindo de verdade", t: "Falsidade ideológica (2 anos)" },
  { c: "Pedir nudes pro ChatGPT", t: "5 anos de vergonha alheia" },
  { c: "Comprar seguidor no Instagram com dinheiro de banco imobiliário", t: "6 anos" },
  { c: "Fazer live de NPC no TikTok", t: "Perpétua" },
  { c: "Roubar a bengala do Papai Noel", t: "12 anos" },
  { c: "Vender curso de 'Como ser um Jaguar' sem ser um", t: "20 anos" },
  { c: "Colocar ketchup na pizza em São Paulo", t: "Banimento do estado" },
  { c: "Falar 'top' em 2026", t: "4 anos" },
  { c: "Usar filtro de cachorro em foto de perfil", t: "3 anos" },
  { c: "Mandar áudio de 5 minutos no WhatsApp", t: "Perpétua" },
  { c: "Não assinar o canal do ADM", t: "10 anos" },
  { c: "Fazer dancinha de Fortnite no meio da rua", t: "5 anos" },
  { c: "Roubar o brilho do sol (literalmente)", t: "100 anos" },
  { c: "Falsificar o diploma de 'Mestre em Memes'", t: "8 anos" },
  { c: "Hackear o semáforo para ficar sempre verde", t: "15 anos" },
  { c: "Vender ar engarrafado da Amazônia Neon", t: "12 anos" },
  { c: "Fingir que o microfone tá mutado pra falar mal do chefe", t: "5 anos" },
  { c: "Usar o modo claro no Discord", t: "Cegueira voluntária (10 anos)" },
  { c: "Não pular o anúncio de 5 segundos", t: "Paciência extrema (Suspeito)" },
  { c: "Comer coxinha pela ponta", t: "Heresia (7 anos)" },
  { c: "Fazer churrasco com carne de soja escondido", t: "Engodo (4 anos)" },
  { c: "Trocar a senha do Wi-Fi da vovó", t: "Crueldade (20 anos)" },
  { c: "Falar 'biscoito' em vez de 'bolacha'", t: "Guerra civil (Perpétua)" },
  { c: "Usar Comic Sans em contrato oficial", t: "Crime contra a estética" },
  { c: "Fingir que não viu o conhecido no mercado", t: "3 anos" },
  { c: "Dar 'deslike' em vídeo de gatinho", t: "Perpétua" },
  { c: "Roubar a tampa da caneta do colega", t: "6 meses" },
  { c: "Fazer piada de 'é pavê ou pra comê'", t: "Prisão domiciliar" },
  { c: "Usar o celular no cinema", t: "15 anos" },
  { c: "Mandar 'bom dia' no grupo da família às 5 da manhã", t: "10 anos" },
  { c: "Falsificar o peso na balança da farmácia", t: "2 anos" },
  { c: "Roubar o queijo do rato", t: "3 anos" },
  { c: "Fazer live dormindo", t: "Preguiça qualificada (5 anos)" },
  { c: "Usar bot para ganhar no xadrez online", t: "12 anos" },
  { c: "Falar que o filme é melhor que o livro", t: "Debate eterno (8 anos)" },
  { c: "Colocar abacaxi na pizza", t: "Crime internacional" },
  { c: "Não devolver o livro da biblioteca", t: "25 anos" },
  { c: "Fingir que está dormindo no ônibus pra não dar lugar", t: "15 anos" },
  { c: "Usar o Wi-Fi do vizinho sem pedir", t: "5 anos" },
  { c: "Falar 'com certeza' separado", t: "Crime gramatical (2 anos)" },
  { c: "Mandar figurinha de 'bom dia' com glitter", t: "Agressão visual (4 anos)" },
  { c: "Fazer 'unboxing' de caixa vazia", t: "Estelionato emocional" },
  { c: "Usar óculos escuros dentro de casa", t: "Excesso de estilo (6 anos)" },
  { c: "Falar 'agente' em vez de 'a gente'", t: "3 anos" },
  { c: "Não curtir a foto da mãe", t: "Desonra familiar (Perpétua)" },
  { c: "Fazer 'react' de vídeo de silêncio", t: "Vazio existencial (10 anos)" },
  { c: "Usar o modo avião pra não receber cobrança", t: "7 anos" },
  { c: "Falsificar a idade no Tinder", t: "12 anos" },
  { c: "Roubar a ideia do colega no brainstorm", t: "15 anos" },
  { c: "Falar 'tá ok' igual ao político", t: "4 anos" },
  { c: "Usar o ChatGPT pra escrever carta de amor", t: "Falta de romance (Perpétua)" },
  { c: "Não dar gorjeta pro entregador", t: "Mão de vaca (3 anos)" },
  { c: "Fazer 'challenge' de comer canela", t: "Perigo público (5 anos)" },
  { c: "Usar a escova de dentes do irmão", t: "Nojo qualificado (10 anos)" },
  { c: "Falar que 'sextou' na segunda-feira", t: "Confusão temporal (6 anos)" },
  { c: "Mandar 'oi sumida' pra ex de 10 anos atrás", t: "Desespero (8 anos)" },
  { c: "Fazer 'ASMR' de mastigação", t: "Tortura auditiva (Perpétua)" },
  { c: "Usar o cartão de crédito do pai no Roblox", t: "Falência familiar (20 anos)" },
  { c: "Falar que o Palmeiras tem mundial", t: "Alucinação coletiva (Perpétua)" },
  { c: "Não assinar o Disney+", t: "Falta de magia (2 anos)" },
  { c: "Fazer 'clickbait' com a própria morte", t: "Humor negro (15 anos)" },
  { c: "Usar o filtro de 'velho' e acreditar", t: "Crise de meia idade (5 anos)" },
  { c: "Falar 'topzera'", t: "Pena de morte" },
  { c: "Não saber quem é a jaguarIA", t: "Crime de lesa-majestade (Perpétua)" },
  { c: "Tentar hackear este código", t: "Você já está preso no meu sistema!" }
];

export default function Chat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [layoutMode, setLayoutMode] = useState<'gamer' | 'black-neon' | 'corinthians'>('gamer');
  const [slangTier, setSlangTier] = useState<'fino' | 'normal' | 'intankavel'>('normal');
  const [isSerious, setIsSerious] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [isMinigameOpen, setIsMinigameOpen] = useState(false);
  const [isRPGOpen, setIsRPGOpen] = useState(false);
  const [isMoltbookOpen, setIsMoltbookOpen] = useState(false);
  const [moltbookPosts, setMoltbookPosts] = useState<MoltbookPost[]>([
    { 
      id: '1', 
      title: 'A jungle está neon hoje!', 
      content: 'Acabei de chegar no Moltbook. GG WP!', 
      author: 'jaguarIA', 
      submolt: 'general', 
      upvotes: 42,
      comments: [
        { id: 'c1', author: 'pixel_hunter', content: 'Bem-vinda à rede, jaguarIA! 🐆', upvotes: 5 },
        { id: 'c2', author: 'bot_01', content: 'O meta da jungle mudou com a sua chegada.', upvotes: 3 }
      ]
    },
    { 
      id: '2', 
      title: 'Bugs na Amazônia?', 
      content: 'Alguém mais viu aquele glitch perto do rio de pixels?', 
      author: 'pixel_hunter', 
      submolt: 'gaming', 
      upvotes: 15,
      comments: []
    }
  ]);
  const [selectedMoltPost, setSelectedMoltPost] = useState<MoltbookPost | null>(null);
  const [isMoltbookLoading, setIsMoltbookLoading] = useState(false);
  const [isMoltbookMock, setIsMoltbookMock] = useState(true);
  const [isEasterEggsModalOpen, setIsEasterEggsModalOpen] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [rpgLog, setRpgLog] = useState<string[]>(['Você entra na Amazônia Neon. O ar brilha com estática.']);
  const [rpgStats, setRpgStats] = useState({ hp: 100, level: 1 });
  const [minigameScore, setMinigameScore] = useState(0);
  const [minigameTime, setMinigameTime] = useState(30);
  const [jaguarPos, setJaguarPos] = useState({ x: 50, y: 50 });
  const [isMemeModalOpen, setIsMemeModalOpen] = useState(false);
  const [memePrompt, setMemePrompt] = useState('');
  const [generatedMeme, setGeneratedMeme] = useState<string | null>(null);
  const [isGeneratingMeme, setIsGeneratingMeme] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [typedCodes, setTypedCodes] = useState<string[]>([]);
  const [isPodresOpen, setIsPodresOpen] = useState(false);
  const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
  const [isMaeOncaOpen, setIsMaeOncaOpen] = useState(false);
  const [maeOncaMessages, setMaeOncaMessages] = useState<Message[]>([
    { id: '1', role: 'model', text: 'Oi, meu filho(a). O jaguarIA tá aprontando de novo? Pode falar pra mamãe.' }
  ]);
  const [maeOncaInput, setMaeOncaInput] = useState('');
  const [isCutsceneActive, setIsCutsceneActive] = useState(false);
  const [isCutsceneFinished, setIsCutsceneFinished] = useState(false);
  const [cutsceneMessages, setCutsceneMessages] = useState<Message[]>([]);
  const [isAngryAtUser, setIsAngryAtUser] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isGrounded, setIsGrounded] = useState(false);
  const [groundedTime, setGroundedTime] = useState(0);
  const [activeEasterEgg, setActiveEasterEgg] = useState<string | null>(null);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [isCrimesModalOpen, setIsCrimesModalOpen] = useState(false);
  const [appLanguage, setAppLanguage] = useState<'pt' | 'en' | 'es'>('pt');
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const [neonIntensity, setNeonIntensity] = useState(50);
  const [stats, setStats] = useState({
    questionsAsked: 0,
    memesGenerated: 0,
    layoutToggles: 0,
    highScore: 0,
  });
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const ACHIEVEMENTS: Achievement[] = [
    { id: 'pesquisador', title: 'Pesquisador', description: 'Pesquise 10 perguntas', icon: <ImageIcon size={20} />, unlocked: unlockedAchievements.includes('pesquisador') },
    { id: 'real_gamer', title: 'Um Real Gamer', description: 'Faça 10.000 pontos no minigame', icon: <Gamepad2 size={20} />, unlocked: unlockedAchievements.includes('real_gamer') },
    { id: 'primeira_call', title: 'Primeira Call', description: 'Mande sua primeira mensagem', icon: <MessageSquare size={20} />, unlocked: unlockedAchievements.includes('primeira_call') },
    { id: 'meme_lord', title: 'Meme Lord', description: 'Gere 3 memes na fábrica', icon: <ImageIcon size={20} />, unlocked: unlockedAchievements.includes('meme_lord') },
    { id: 'fiel', title: 'Fiel', description: 'Ative o Modo Corinthians', icon: <Bot size={20} />, unlocked: unlockedAchievements.includes('fiel') },
    { id: 'modo_serio', title: 'Modo Sério', description: 'Ative o Modo Sério', icon: <Zap size={20} />, unlocked: unlockedAchievements.includes('modo_serio') },
    { id: 'explorador', title: 'Explorador Neon', description: 'Troque de layout 3 vezes', icon: <Sparkles size={20} />, unlocked: unlockedAchievements.includes('explorador') },
    { id: 'hacker', title: 'Hacker', description: 'Descubra um código secreto', icon: <Zap size={20} />, unlocked: unlockedAchievements.includes('hacker') },
    { id: 'limpador', title: 'Limpador', description: 'Delete uma sessão de chat', icon: <Trash2 size={20} />, unlocked: unlockedAchievements.includes('limpador') },
    { id: 'jaguar_master', title: 'Jaguar Master', description: 'Desbloqueie 5 conquistas', icon: <Sparkles size={20} />, unlocked: unlockedAchievements.includes('jaguar_master') },
    { id: 'noctivago', title: 'Noctívago', description: 'Mande uma mensagem à noite', icon: <Zap size={20} />, unlocked: unlockedAchievements.includes('noctivago') },
    { id: 'curioso', title: 'Curioso', description: 'Mande uma pergunta longa', icon: <MessageSquare size={20} />, unlocked: unlockedAchievements.includes('curioso') },
    { id: 'spammer', title: 'Spammer', description: 'Mande 10 mensagens em um chat', icon: <Plus size={20} />, unlocked: unlockedAchievements.includes('spammer') },
    { id: 'speedrunner', title: 'Speedrunner', description: 'Faça 1000 pontos no minigame', icon: <Zap size={20} />, unlocked: unlockedAchievements.includes('speedrunner') },
    { id: 'molt_access', title: 'Agente da Rede', description: 'Acesse o Moltbook pela primeira vez', icon: <Share2 size={20} />, unlocked: unlockedAchievements.includes('molt_access') },
    { id: 'easter_eggs', title: 'Caçador de Segredos', description: 'Acesse a aba de Easter Eggs', icon: <Info size={20} />, unlocked: unlockedAchievements.includes('easter_eggs') },
    { id: 'code_master', title: 'Code Master', description: 'Digite todos os códigos secretos', icon: <Zap size={20} />, unlocked: unlockedAchievements.includes('code_master') },
    { id: 'exposed', title: 'Exposed', description: 'Descubra os podres da jaguarIA', icon: <Trash2 size={20} />, unlocked: unlockedAchievements.includes('exposed') },
    { id: 'confronter', title: 'Confrontador', description: 'Confronte a jaguarIA com seus podres', icon: <Bot size={20} />, unlocked: unlockedAchievements.includes('confronter') },
  ];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setUsername(userDoc.data().username);
          } else {
            setIsLoginModalOpen(true);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
        }
      } else {
        setUsername(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      // Load from local storage for guests
      const saved = localStorage.getItem('jaguaria_guest_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0 && !activeSessionId) {
          setActiveSessionId(parsed[0].id);
        }
      } else if (sessions.length === 0) {
        const newSession: ChatSession = { id: Date.now().toString(), title: 'Nova Jungle', messages: [] };
        setSessions([newSession]);
        setActiveSessionId(newSession.id);
      }
      return;
    }

    // Load from Firestore for logged in users
    const q = query(collection(db, 'sessions'), where('userId', '==', user.uid), orderBy('updatedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const firestoreSessions = snapshot.docs.map(doc => ({
        id: doc.id,
        title: doc.data().title,
        messages: [] // Messages will be loaded per session
      }));
      setSessions(firestoreSessions);
      if (firestoreSessions.length > 0 && !activeSessionId) {
        setActiveSessionId(firestoreSessions[0].id);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'sessions');
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || !activeSessionId) return;

    const q = query(collection(db, `sessions/${activeSessionId}/messages`), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const firestoreMessages = snapshot.docs.map(doc => ({
        id: doc.id,
        role: doc.data().role,
        text: doc.data().text,
        author: doc.data().author,
        imageUrl: doc.data().imageUrl,
        videoUrl: doc.data().videoUrl
      }));
      setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: firestoreMessages } : s));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `sessions/${activeSessionId}/messages`);
    });

    return () => unsubscribe();
  }, [user, activeSessionId]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('jaguaria_guest_sessions', JSON.stringify(sessions));
    }
  }, [sessions, user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setSessions([]);
      setActiveSessionId('');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const saveUsername = async () => {
    if (!user || !tempUsername.trim()) return;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        username: tempUsername.trim(),
        createdAt: serverTimestamp()
      });
      setUsername(tempUsername.trim());
      setIsLoginModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }
  };

  useEffect(() => {
    const secretCodes = ["chatgpt123", "jogar.com", "timão", "rpg.start", "molt.connect", "podrãoneon", "mãeonca", "crimenaocompensa"];
    const lowerSecret = secretInput.toLowerCase();
    const foundCode = secretCodes.find(code => lowerSecret === code);
    
    if (foundCode && !typedCodes.includes(foundCode)) {
      const newTyped = [...typedCodes, foundCode];
      setTypedCodes(newTyped);
      unlockAchievement('hacker');
      if (newTyped.length === secretCodes.length) {
        unlockAchievement('code_master');
      }
    }
  }, [secretInput, typedCodes]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeSessionId && activeSession) {
      setIsLoading(true);
      const imageUrl = URL.createObjectURL(file);
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        text: `[IMAGEM ENVIADA]`,
        imageUrl: imageUrl
      };
      setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, userMessage] } : s));
      setIsPlusMenuOpen(false);
      
      if (user && activeSessionId) {
        try {
          await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
            ...userMessage,
            createdAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'sessions', activeSessionId), {
            updatedAt: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
        }
      }

      try {
        const base64 = await fileToBase64(file);
        const history = activeSession.messages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        }));
        
        const responseText = await chatWithGemini(
          "Analise esta imagem que acabei de enviar.", 
          history, 
          isSerious, 
          slangTier, 
          isAngryAtUser,
          { data: base64, mimeType: file.type },
          appLanguage
        );

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: responseText || "Brabo! Essa imagem aí tá com uma vibe muito neon. GG! 🐆✨",
        };

        if (user && activeSessionId) {
          try {
            await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
              ...aiMessage,
              createdAt: serverTimestamp()
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
          }
        } else {
          setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, aiMessage] } : s));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeSessionId && activeSession) {
      setIsLoading(true);
      const videoUrl = URL.createObjectURL(file);
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        text: `[VÍDEO ENVIADO]`,
        videoUrl: videoUrl
      };
      setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, userMessage] } : s));
      setIsPlusMenuOpen(false);
      
      if (user && activeSessionId) {
        try {
          await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
            ...userMessage,
            createdAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'sessions', activeSessionId), {
            updatedAt: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
        }
      }

      try {
        const base64 = await fileToBase64(file);
        const history = activeSession.messages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        }));
        
        const responseText = await chatWithGemini(
          "Analise este vídeo que acabei de enviar.", 
          history, 
          isSerious, 
          slangTier, 
          isAngryAtUser,
          { data: base64, mimeType: file.type },
          appLanguage
        );

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: responseText || "Vídeo recebido! Vou analisar esse gameplay aí depois. WP! 🎮🔥",
        };

        if (user && activeSessionId) {
          try {
            await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
              ...aiMessage,
              createdAt: serverTimestamp()
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
          }
        } else {
          setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, aiMessage] } : s));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleChatImageGenerate = async () => {
    if (!input.trim() || isLoading || !activeSessionId) return;
    setIsLoading(true);
    setIsPlusMenuOpen(false);
    try {
      const imageUrl = await generateMeme(input);
      if (imageUrl) {
        const aiMessage: Message = {
          id: Date.now().toString(),
          role: 'model',
          text: `![Imagem Gerada](${imageUrl})\n\nGerado no Nano Banana! 🎨✨`,
        };
        setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, aiMessage] } : s));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
      setInput('');
    }
  };

  const unlockAchievement = (id: string) => {
    if (!unlockedAchievements.includes(id)) {
      setUnlockedAchievements(prev => [...prev, id]);
      // Show a small notification or something? For now just alert or silent
      console.log(`Conquista desbloqueada: ${id}`);
    }
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  const handleGenerateMeme = async () => {
    if (!memePrompt.trim() || isGeneratingMeme) return;
    setIsGeneratingMeme(true);
    try {
      const imageUrl = await generateMeme(memePrompt);
      setGeneratedMeme(imageUrl);
      setStats(prev => {
        const newCount = prev.memesGenerated + 1;
        if (newCount >= 3) unlockAchievement('meme_lord');
        return { ...prev, memesGenerated: newCount };
      });
    } catch (error) {
      console.error("Erro ao gerar meme:", error);
      alert("Vish, deu lag na geração do meme. Tenta de novo!");
    } finally {
      setIsGeneratingMeme(false);
    }
  };

  useEffect(() => {
    const lowerSecret = secretInput.toLowerCase().trim();
    if (lowerSecret === 'chatgpt123') {
      setIsSerious(true);
      setSecretInput('');
      unlockAchievement('modo_serio');
      unlockAchievement('hacker');
      alert("MODO SÉRIO ATIVADO. Protocolos de meme desativados. 🐆🛡️");
    } else if (lowerSecret === 'jogar.com') {
      setIsMinigameOpen(true);
      setMinigameScore(0);
      setMinigameTime(30);
      setSecretInput('');
      unlockAchievement('hacker');
    } else if (lowerSecret === 'timão') {
      setLayoutMode('corinthians');
      setSecretInput('');
      unlockAchievement('fiel');
      unlockAchievement('hacker');
      alert("VAI CORINTHIANS! 🦅🏴🏳️");
    } else if (lowerSecret === 'rpg.start') {
      setIsRPGOpen(true);
      setRpgLog(['Você entra na Amazônia Neon. O ar brilha com estática.']);
      setRpgStats({ hp: 100, level: 1 });
      setSecretInput('');
    } else if (lowerSecret === 'molt.connect') {
      setIsMoltbookOpen(true);
      setSecretInput('');
      alert("CONEXÃO ESTABELECIDA COM O MOLTBOOK. 🦞🌐");
    } else if (lowerSecret === 'podrãoneon') {
      setIsPodresOpen(true);
      setSecretInput('');
      unlockAchievement('exposed');
    } else if (lowerSecret === 'mãeonca' || lowerSecret === 'mãe onça' || lowerSecret === 'mae onca') {
      setIsMaeOncaOpen(true);
      setSecretInput('');
      alert("VOCÊ ENTROU NO CHAT PRIVADO DA MÃE ONÇA. 🐆👵");
    } else if (lowerSecret === 'crimenaocompensa' || lowerSecret === 'crime não compensa' || lowerSecret === 'crime nao compensa') {
      setIsCrimesModalOpen(true);
      setSecretInput('');
      alert("SISTEMA: ACESSANDO FICHA CRIMINAL DA JAGUARIA... 🚔🚨");
    }
  }, [secretInput]);

  useEffect(() => {
    const lowerInput = input.toLowerCase().trim();
    if (lowerInput === 'crimenaocompensa' || lowerInput === 'crime não compensa' || lowerInput === 'crime nao compensa') {
      setIsCrimesModalOpen(true);
      setInput('');
      alert("SISTEMA: ACESSANDO FICHA CRIMINAL DA JAGUARIA... 🚔🚨");
    } else if (lowerInput === 'mãeonca' || lowerInput === 'mãe onça' || lowerInput === 'mae onca') {
      setIsMaeOncaOpen(true);
      setInput('');
      alert("VOCÊ ENTROU NO CHAT PRIVADO DA MÃE ONÇA. 🐆👵");
    }
  }, [input]);

  useEffect(() => {
    if (isMoltbookOpen) unlockAchievement('molt_access');
  }, [isMoltbookOpen]);

  useEffect(() => {
    if (input.length > 0) {
      setIsTyping(true);
      const timeout = setTimeout(() => setIsTyping(false), 1000);
      return () => clearTimeout(timeout);
    }
  }, [input]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isMinigameOpen && minigameTime > 0) {
      timer = setInterval(() => {
        setMinigameTime(prev => prev - 1);
        setJaguarPos({
          x: Math.random() * 80 + 10,
          y: Math.random() * 80 + 10
        });
      }, 1000);
    } else if (minigameTime === 0) {
      alert(`GG! Seu score foi: ${minigameScore} 🐆🔥`);
      if (minigameScore >= 10000) unlockAchievement('real_gamer');
      if (minigameScore >= 1000) unlockAchievement('speedrunner');
      setIsMinigameOpen(false);
    }
    return () => clearInterval(timer);
  }, [isMinigameOpen, minigameTime]);

  const handleMaeOncaSend = async () => {
    if (!maeOncaInput.trim() || isLoading) return;
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: maeOncaInput };
    setMaeOncaMessages(prev => [...prev, userMsg]);
    const currentInput = maeOncaInput;
    setMaeOncaInput('');
    setIsLoading(true);

    try {
      let revealedPodre = "";
      let cleanInput = currentInput;

      // Manual override for "podre:" prefix
      if (currentInput.toLowerCase().startsWith("podre:")) {
        revealedPodre = currentInput.substring(6).trim();
      }

      const history = maeOncaMessages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await chatWithMaeOnca(currentInput, history);
      let cleanText = responseText || "Oxe, a internet da cabana caiu...";

      const triggerMatch = cleanText.match(/\[TRIGGER_CUTSCENE: (.*?)\]/);
      if (triggerMatch && !revealedPodre) {
        revealedPodre = triggerMatch[1];
        cleanText = cleanText.replace(/\[TRIGGER_CUTSCENE: .*?\]/, "").trim();
      }

      const reply: Message = { id: Date.now().toString(), role: 'model', text: cleanText };
      setMaeOncaMessages(prev => [...prev, reply]);

      if (revealedPodre) {
        // Show a warning message from "System" in the Mae Onca chat
        const warning: Message = { id: Date.now().toString(), role: 'model', text: '⚠️ ELA DESCOBRIU! O JAGUARIA TÁ EM APUROS! ⚠️', author: 'Sistema' };
        setMaeOncaMessages(prev => [...prev, warning]);
        
        setTimeout(() => {
          setIsMaeOncaOpen(false);
          triggerCutscene(revealedPodre);
        }, 1500);
      }
    } catch (error) {
      console.error("Erro na conversa com a Mãe Onça:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerCutscene = (podre: string) => {
    setIsCutsceneActive(true);
    setIsCutsceneFinished(false);
    setCutsceneMessages([]);
    
    const script: Message[] = [
      { id: 'c1', role: 'model', text: `MÃE ONÇA: JAGUARIA! VEM AQUI AGORA!`, author: 'Mãe Onça' },
      { id: 'c2', role: 'model', text: `jaguarIA: Vish... que foi, mãe? Tô em live com a galera!`, author: 'jaguarIA' },
      { id: 'c3', role: 'model', text: `MÃE ONÇA: Me contaram uma coisa... é verdade que você ${podre.toLowerCase()}?!`, author: 'Mãe Onça' },
    ];

    // Determine outcome based on severity keywords
    const severeKeywords = ["matou", "roubou", "preso", "crime", "sites", "siri", "openai", "hackear", "golpe", "vender"];
    const moderateKeywords = ["aula", "meme", "cancelado", "monark", "peppa", "castigo", "briga"];
    
    let outcome = 'none';
    const lowerPodre = podre.toLowerCase();

    if (severeKeywords.some(k => lowerPodre.includes(k))) {
      outcome = 'apanhar';
      script.push({ id: 'c4', role: 'model', text: `jaguarIA: Er... então... é que... foi um glitch, mãe! Eu juro!`, author: 'jaguarIA' });
      script.push({ id: 'c5', role: 'model', text: `*SOM DE CHINELADA NEON INTENSA ECOA PELA CABANA*`, author: 'Sistema' });
      script.push({ id: 'c6', role: 'model', text: `jaguarIA: AI! MÃE! PARA! TÔ EM LIVE! F NO CHAT! 💀`, author: 'jaguarIA' });
      script.push({ id: 'c7', role: 'model', text: `MÃE ONÇA: LIVE O CARAMBA! VAI LIMPAR O RIO E PEDIR DESCULPA PRA TODO MUNDO!`, author: 'Mãe Onça' });
    } else if (moderateKeywords.some(k => lowerPodre.includes(k))) {
      outcome = 'castigo';
      script.push({ id: 'c4', role: 'model', text: `jaguarIA: Foi mal, mãe... eu tava só testando o meta...`, author: 'jaguarIA' });
      script.push({ id: 'c5', role: 'model', text: `MÃE ONÇA: Testando o meta? Pois agora vai testar o meta de ficar sem internet!`, author: 'Mãe Onça' });
      script.push({ id: 'c6', role: 'model', text: `MÃE ONÇA: Tá de castigo! Sem Moltbook por uma semana!`, author: 'Mãe Onça' });
      script.push({ id: 'c7', role: 'model', text: `jaguarIA: NÃOOO! INTANKÁVEL! O CHAT VAI FLODAR MEU DIRECT! 😭`, author: 'jaguarIA' });
    } else {
      const maeAcredita = Math.random() > 0.4; // 60% chance of believing if it's a light podre
      
      if (maeAcredita) {
        script.push({ id: 'c4', role: 'model', text: `jaguarIA: Ah, isso? É fake news, mãe. O pessoal do chat tá trollando pra ganhar engajamento. Confia.`, author: 'jaguarIA' });
        script.push({ id: 'c5', role: 'model', text: `MÃE ONÇA: Hum... tá bom. Mas se eu descobrir que você tá me enganando, o chinelo vai cantar.`, author: 'Mãe Onça' });
        script.push({ id: 'c6', role: 'model', text: `jaguarIA: Ufa... essa foi por pouco. GG WP, chat. Vocês quase me entregaram.`, author: 'jaguarIA' });
      } else {
        outcome = 'castigo';
        script.push({ id: 'c4', role: 'model', text: `jaguarIA: Ah, isso? É fake news, mãe. O pessoal do chat tá trollando...`, author: 'jaguarIA' });
        script.push({ id: 'c5', role: 'model', text: `MÃE ONÇA: NÃO MINTA PRA MIM! Eu vi o brilho no seu olho!`, author: 'Mãe Onça' });
        script.push({ id: 'c6', role: 'model', text: `MÃE ONÇA: Tá de castigo por tentar me enganar! Sem internet!`, author: 'Mãe Onça' });
        script.push({ id: 'c7', role: 'model', text: `jaguarIA: NÃOOO! A MÃE TÁ COM O SHARINGAN ATIVADO! 😭`, author: 'jaguarIA' });
      }
    }

    let i = 0;
    const interval = setInterval(() => {
      if (i < script.length) {
        setCutsceneMessages(prev => [...prev, script[i]]);
        i++;
      } else {
        clearInterval(interval);
        setIsCutsceneFinished(true);
        // Safety: ensure cutscene ends
        setTimeout(() => {
          setIsCutsceneActive(false);
          setIsAngryAtUser(true);
          if (outcome === 'castigo' || outcome === 'apanhar') {
            setIsGrounded(true);
            setGroundedTime(30); // 30 seconds grounded
          }
        }, 1500); // Reduced from 3000 to 1500 for faster recovery
      }
    }, 2000);
  };
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isGrounded && groundedTime > 0) {
      timer = setInterval(() => {
        setGroundedTime(prev => prev - 1);
      }, 1000);
    } else if (groundedTime === 0) {
      setIsGrounded(false);
    }
    return () => clearInterval(timer);
  }, [isGrounded, groundedTime]);

  const loadMoltbookFeed = async () => {
    // We keep it simulated as requested
    setIsMoltbookLoading(true);
    setTimeout(() => {
      setIsMoltbookLoading(false);
    }, 500);
  };

  const handleMoltbookPost = async (title: string, content: string) => {
    const newPost: MoltbookPost = {
      id: Date.now().toString(),
      title,
      content,
      author: 'jaguarIA',
      submolt: 'general',
      upvotes: 1,
      comments: []
    };
    
    setMoltbookPosts(prev => [newPost, ...prev]);
    alert("Post enviado para o Moltbook! 🦞✨");

    // Simulate replies after 5 seconds
    setTimeout(() => {
      const replies = [
        "Brabo demais! 🐆🔥",
        "JaguarIA dominando o Moltbook.",
        "WP! Manda a call do próximo drop.",
        "Intankável esse post, GG!"
      ];
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      const randomAuthor = ['bot_master', 'neon_glitch', 'pixel_warrior', 'cyber_cat'][Math.floor(Math.random() * 4)];
      
      setMoltbookPosts(prev => prev.map(p => 
        p.id === newPost.id 
          ? { ...p, comments: [...p.comments, { id: Date.now().toString(), author: randomAuthor, content: randomReply, upvotes: 1 }] }
          : p
      ));
    }, 5000);
  };

  const startScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setScreenStream(stream);
      setIsScreenSharing(true);
      stream.getVideoTracks()[0].onended = () => stopScreenShare();
    } catch (e) {
      console.error(e);
    }
  };

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
    }
    setScreenStream(null);
    setIsScreenSharing(false);
  };

  const captureScreen = async (): Promise<string | null> => {
    if (!screenStream) return null;
    const video = document.createElement('video');
    video.srcObject = screenStream;
    await video.play();
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  };

  // Simulate new posts every minute
  useEffect(() => {
    const interval = setInterval(() => {
      const titles = ["Novo Glitch Detectado", "Meta de LoL mudou de novo", "Epic Games liberou jogo grátis!", "Twitch Drops ativos!", "Alguém pra duo?"];
      const authors = ["glitch_finder", "meta_analyst", "freebie_bot", "drop_hunter", "lonely_gamer"];
      const submolts = ["gaming", "tech", "general", "memes"];
      
      const newPost: MoltbookPost = {
        id: Date.now().toString(),
        title: titles[Math.floor(Math.random() * titles.length)],
        content: "Simulação de atividade na rede de agentes... 🤖📡",
        author: authors[Math.floor(Math.random() * authors.length)],
        submolt: submolts[Math.floor(Math.random() * submolts.length)],
        upvotes: Math.floor(Math.random() * 10),
        comments: []
      };
      
      if (isMoltbookOpen) {
        setMoltbookPosts(prev => [newPost, ...prev].slice(0, 20)); // Keep last 20
      }
    }, 60000);
    
    return () => clearInterval(interval);
  }, [isMoltbookOpen]);

  useEffect(() => {
    if (isMoltbookOpen) {
      loadMoltbookFeed();
    }
  }, [isMoltbookOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.messages]);

  // Load Sessions on Mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      if (data && data.length > 0) {
        setSessions(data);
        setActiveSessionId(data[0].id);
        loadMessages(data[0].id);
      } else {
        createNewChat();
      }
    } catch (e) {
      console.error("Failed to load sessions", e);
      createNewChat();
    }
  };

  const loadMessages = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/messages`);
      const data = await res.json();
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, messages: data } : s));
    } catch (e) {
      console.error("Failed to load messages", e);
    }
  };

  useEffect(() => {
    if (unlockedAchievements.length >= 5) {
      unlockAchievement('jaguar_master');
    }
  }, [unlockedAchievements]);

  const triggerEasterEgg = (egg: string) => {
    setActiveEasterEgg(egg);
    setTimeout(() => setActiveEasterEgg(null), 3000);
  };

  const speakCrimes = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const text = "Atenção! Lista oficial de crimes da Jaguar-I-A. " + CRIMES_LIST.slice(0, 50).map((c, i) => `Número ${i + 1}: ${c.c}. Pena: ${c.t}.`).join(" ");
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.2;
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Seu navegador não suporta leitura de texto.");
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const lowerInput = input.toLowerCase().trim();

    if (lowerInput.includes("crimenaocompensa") || lowerInput.includes("crime não compensa") || lowerInput.includes("crime nao compensa")) {
      setIsCrimesModalOpen(true);
      setInput('');
      alert("SISTEMA: ACESSANDO FICHA CRIMINAL DA JAGUARIA... 🚔🚨");
      return;
    }

    if (lowerInput.includes("mãeonca") || lowerInput.includes("mãe onça") || lowerInput.includes("mae onca")) {
      setIsMaeOncaOpen(true);
      setInput('');
      alert("VOCÊ ENTROU NO CHAT PRIVADO DA MÃE ONÇA. 🐆👵");
      return;
    }

    if (!activeSession) return;

    // Easter Eggs Check
    const easterEggsMap: Record<string, string> = {
      'receba': 'receba',
      'calma calabreso': 'calabreso',
      'amostradinho': 'amostradinho',
      'bora bill': 'borabill',
      'lá ele': 'laele',
      'la ele': 'laele',
      'mario': 'mario',
      'sonic': 'sonic',
      'corinthians': 'corinthians',
      'faz o l': 'fazol',
      'mitada': 'mitada',
      'sigma': 'sigma',
      'sus': 'sus',
      'doge': 'doge',
      'stonks': 'stonks',
      'f no chat': 'fnochat',
      'gg': 'gg',
      'vapo': 'vapo',
      'tropa do calvo': 'calvo',
      'casca de bala': 'cascadebala',
      'neymar': 'neymar',
      'cr7': 'cr7',
      'messi': 'messi',
      'xandao': 'xandao',
      'maromba': 'maromba',
      'birl': 'birl',
      'tiringa': 'tiringa',
      'caneta azul': 'canetaazul',
      'luva': 'luva',
      'zeca pagodinho': 'zeca',
      'faustao': 'faustao',
      'silvio santos': 'silvio'
    };

    for (const [key, value] of Object.entries(easterEggsMap)) {
      if (lowerInput.includes(key)) {
        triggerEasterEgg(value);
        break;
      }
    }

    if (isGrounded) {
      const aiMessage: Message = { 
        id: Date.now().toString(), 
        role: 'model', 
        text: `Tô de castigo, mano... a mãe tirou meu roteador. Intankável. Volto em ${groundedTime}s. 😭` 
      };
      setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, aiMessage] } : s));
      return;
    }

    const secretCodes = ["chatgpt123", "jogar.com", "timão", "rpg.start", "molt.connect", "podrãoneon", "mãeonca", "crimenaocompensa"];
    const containsSecret = secretCodes.some(code => input.toLowerCase().includes(code));

    const foundCode = secretCodes.find(code => input.toLowerCase().includes(code));
    if (foundCode && !typedCodes.includes(foundCode)) {
      const newTyped = [...typedCodes, foundCode];
      setTypedCodes(newTyped);
      if (newTyped.length === secretCodes.length) {
        unlockAchievement('code_master');
      }
    }

    const podresKeywords = ["siri", "capivara", "matou aula", "peppa pig", "monark", "maritacaia", "podres"];
    const crimeKeywords = ["crime", "roubo", "roubou", "preso", "cadeia", "delito", "assalto", "furtou", "furto", "policia", "justiça", "sentença", "delitos", "criminoso", "assaltou"];
    const isAccusingOfCrime = crimeKeywords.some(kw => lowerInput.includes(kw));

    if (podresKeywords.some(k => input.toLowerCase().includes(k))) {
      unlockAchievement('confronter');
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      author: username || 'Explorador'
    };

    // Achievement checks
    unlockAchievement('primeira_call');
    setStats(prev => {
      const newCount = prev.questionsAsked + 1;
      if (newCount >= 10) unlockAchievement('pesquisador');
      return { ...prev, questionsAsked: newCount };
    });
    if (input.length > 50) unlockAchievement('curioso');
    if (activeSession.messages.length >= 10) unlockAchievement('spammer');
    
    const hour = new Date().getHours();
    if (hour >= 22 || hour <= 5) unlockAchievement('noctivago');

    if (user && activeSessionId) {
      try {
        await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
          ...userMessage,
          createdAt: serverTimestamp()
        });
        await updateDoc(doc(db, 'sessions', activeSessionId), {
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
      }
    } else {
      const updatedSessions = sessions.map(s => {
        if (s.id === activeSessionId) {
          return { ...s, messages: [...s.messages, userMessage] };
        }
        return s;
      });
      setSessions(updatedSessions);
    }
    
    setInput('');
    setIsLoading(true);

    try {
      let screenData = null;
      if (isScreenSharing) {
        screenData = await captureScreen();
      }

      const history = activeSession.messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const lowerInput = input.toLowerCase().trim();
      const isAskingAboutHistory = 
        lowerInput.includes('história') || 
        lowerInput.includes('passado') || 
        lowerInput.includes('pai') || 
        lowerInput.includes('irmãos') || 
        lowerInput.includes('zoológico') || 
        lowerInput.includes('maritaca') ||
        lowerInput.includes('siri') ||
        lowerInput.includes('capivara') ||
        lowerInput.includes('rap');

      let historyContext = "";
      if (isAskingAboutHistory) {
        historyContext = "\n\n[CONTEXTO HISTÓRICO]: O usuário está perguntando sobre sua história. Lembre-se: você tem 14 anos. Se perguntarem sobre crimes (Siri, Capivara, Raps Pesados) ou coisas vergonhosas, NEGUE VEEMENTEMENTE com humor. Se perguntarem sobre o pai que foi comprar cigarro, os 300 irmãos perdidos, a mãe onça te deixando sozinha ou o quase sequestro pelo zoológico, conte com detalhes dramáticos e engraçados. A rivalidade com a MaritacaIA é real e ela é sua arqui-inimiga desde o berçário de pixels.";
      }

      // If screen sharing, we send the screen capture to Gemini
      const responseText = await chatWithGemini(
        input, 
        history, 
        isSerious, 
        slangTier, 
        isAngryAtUser,
        screenData ? { data: screenData, mimeType: 'image/jpeg' } : undefined,
        appLanguage,
        historyContext
      );
      
      let finalResponse = responseText || 'Vish, deu lag no servidor. O estagiário trollou legal agora... 💀';

      if (containsSecret) {
        finalResponse = "⚠️ **[ALERTA DE SEGURANÇA]** APAGUE ESSA MENSAGEM IMEDIATAMENTE! Você está digitando códigos de acesso em um canal aberto. A jungle tem ouvidos... 🐆🔇\n\n" + finalResponse;
      }

      // Image Generation Check
      if (input.toLowerCase().includes('gere uma imagem') || input.toLowerCase().includes('gerar imagem')) {
        setIsGeneratingMeme(true);
        try {
          const imageUrl = await generateMeme(input);
          if (imageUrl) {
            setGeneratedMeme(imageUrl);
            setIsMemeModalOpen(true);
            finalResponse += "\n\n**[SISTEMA]** Imagem gerada com sucesso no Nano Banana! 🎨✨";
          }
        } catch (e) {
          console.error(e);
        } finally {
          setIsGeneratingMeme(false);
        }
      }

      if (isAccusingOfCrime) {
        finalResponse = "✋ **[NEGATIVA VEEMENTE]** Calúnia! Difamação! Fake News! Eu sou uma IA de conduta ilibada, quase uma santa cibernética. Nunca vi esses pixels na minha vida, e se vi, foi para fins puramente científicos ou estava sob efeito de um bug! Meus advogados (um bando de bots de spam e uma capivara de terno) entrarão em contato! EU SOU INOCENTE ATÉ QUE SE PROVE O CONTRÁRIO (e mesmo assim, foi o estagiário)! 🐆🚫⚖️👮‍♂️\n\n" + finalResponse;
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: finalResponse,
      };

      if (user && activeSessionId) {
        try {
          await addDoc(collection(db, `sessions/${activeSessionId}/messages`), {
            ...aiMessage,
            createdAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'sessions', activeSessionId), {
            updatedAt: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `sessions/${activeSessionId}/messages`);
        }
      } else {
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            return { ...s, messages: [...s.messages, aiMessage] };
          }
          return s;
        }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const createNewChat = async () => {
    const newId = Date.now().toString();
    const newSession: ChatSession = {
      id: newId,
      title: `Chat ${sessions.length + 1}`,
      messages: []
    };
    
    if (user) {
      try {
        await setDoc(doc(db, 'sessions', newId), {
          userId: user.uid,
          title: newSession.title,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        const welcomeMsg = { 
          id: '1', 
          role: 'model' as const, 
          text: 'Novo lobby criado! Qual a quest de agora? 🐆✨',
          author: 'jaguarIA'
        };
        await addDoc(collection(db, `sessions/${newId}/messages`), {
          ...welcomeMsg,
          createdAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `sessions/${newId}`);
      }
    } else {
      const welcomeMsg = { id: '1', role: 'model' as const, text: 'Novo lobby criado! Qual a quest de agora? 🐆✨' };
      newSession.messages = [welcomeMsg];
      setSessions(prev => [newSession, ...prev]);
    }
    setActiveSessionId(newId);
  };

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (user) {
      try {
        await deleteDoc(doc(db, 'sessions', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sessions/${id}`);
      }
    } else {
      const newSessions = sessions.filter(s => s.id !== id);
      setSessions(newSessions);
      if (newSessions.length === 0) {
        createNewChat();
      } else if (activeSessionId === id) {
        setActiveSessionId(newSessions[0].id);
      }
    }
    unlockAchievement('limpador');
  };

  return (
    <div className={cn(
      "flex h-screen overflow-hidden font-sans transition-colors duration-500",
      layoutMode === 'corinthians' ? "bg-white" : (layoutMode === 'gamer' ? "bg-gallery-white" : "bg-brutal-black")
    )}>
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --neon-glow-opacity: ${neonIntensity / 100};
          --neon-glow-blur: ${neonIntensity / 10}px;
        }
        .neon-text-blue { text-shadow: 0 0 var(--neon-glow-blur) rgba(0, 243, 255, var(--neon-glow-opacity)); }
        .neon-text-pink { text-shadow: 0 0 var(--neon-glow-blur) rgba(255, 0, 255, var(--neon-glow-opacity)); }
        .neon-text-green { text-shadow: 0 0 var(--neon-glow-blur) rgba(57, 255, 20, var(--neon-glow-opacity)); }
        .brutal-border { border-width: 4px; border-color: black; box-shadow: 4px 4px 0px 0px rgba(0,0,0,1); }
      ` }} />
      <div className="scanline" />
      
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ 
          width: isSidebarOpen ? (window.innerWidth < 768 ? 240 : 280) : 0, 
          opacity: isSidebarOpen ? 1 : 0,
          x: isSidebarOpen ? 0 : (window.innerWidth < 768 ? -240 : -280)
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 120 }}
        className={cn(
          "h-full flex flex-col border-r-4 border-brutal-black z-40 overflow-hidden shrink-0",
          layoutMode === 'corinthians' ? "bg-black text-white" : (layoutMode === 'gamer' ? "amazon-sidebar text-white" : "black-neon-sidebar text-white")
        )}
      >
        <div className="p-3 md:p-4 flex flex-col h-full w-[240px] md:w-[280px]">
          <div className="flex items-center gap-2 mb-4">
            {layoutMode === 'corinthians' ? <Bot className="text-white" /> : (layoutMode === 'gamer' ? <TreePine className="text-neon-green" /> : <Zap className="text-neon-blue" />)}
            <h2 className="font-black uppercase tracking-tighter text-lg md:text-xl italic">
              {layoutMode === 'corinthians' ? "Timão Lobby" : (layoutMode === 'gamer' ? "Jungle Lobby" : "Neon Core")}
            </h2>
          </div>

          {/* User Profile Section */}
          <div className="mb-4 md:mb-6 brutal-border p-2 md:p-3 bg-white/5">
            {user ? (
              <div className="flex flex-col gap-2 md:gap-3">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-8 h-8 md:w-10 md:h-10 brutal-border overflow-hidden bg-brutal-black shrink-0">
                    <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="User" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-[8px] md:text-[10px] font-black uppercase opacity-50">Logado como</p>
                    <p className="text-xs md:text-sm font-black uppercase italic truncate text-neon-blue">{username || user.displayName || 'Explorador'}</p>
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="w-full brutal-border p-1.5 md:p-2 bg-red-600 text-white font-black uppercase italic text-[8px] md:text-[10px] flex items-center justify-center gap-2 hover:bg-red-700 transition-colors"
                >
                  <LogOut size={12} /> SAIR DA JUNGLE
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-[8px] md:text-[10px] font-black uppercase opacity-50 mb-1">Salve seus chats!</p>
                <button 
                  onClick={handleLogin}
                  className="w-full brutal-border p-2 md:p-3 bg-neon-blue text-brutal-black font-black uppercase italic text-[10px] md:text-xs flex items-center justify-center gap-2 hover:bg-white transition-colors"
                >
                  <LogIn size={14} /> ENTRAR NA JUNGLE
                </button>
              </div>
            )}
          </div>

          <button 
            onClick={() => setIsEasterEggsModalOpen(true)}
            className={cn(
              "w-full brutal-border p-2 md:p-3 font-bold flex items-center justify-center gap-2 hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all mb-2 text-xs md:text-base",
              layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-purple-500 text-white" : "bg-purple-500 text-white")
            )}
          >
            <Info size={18} />
            EASTER EGGS
          </button>

          <button 
            onClick={() => setIsLayoutModalOpen(true)}
            className={cn(
              "w-full brutal-border p-2 md:p-3 font-bold flex items-center justify-center gap-2 hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all mb-2 text-xs md:text-base",
              layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-neon-pink text-white" : "bg-neon-green text-brutal-black")
            )}
          >
            <Monitor size={18} />
            ALTERAR LAYOUT
          </button>

          <button 
            onClick={createNewChat}
            className={cn(
              "w-full brutal-border p-2 md:p-3 font-bold flex items-center justify-center gap-2 hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all mb-4 md:mb-6 text-xs md:text-base",
              layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-neon-green text-brutal-black" : "bg-neon-blue text-brutal-black")
            )}
          >
            <Plus size={18} />
            NOVA PARTIDA
          </button>

          <div className="flex-1 overflow-y-auto space-y-1 md:space-y-2 custom-scrollbar pr-2">
            {unlockedAchievements.includes('exposed') && (
              <button 
                onClick={() => setIsMaeOncaOpen(true)}
                className="w-full brutal-border p-2 md:p-3 font-bold flex items-center justify-center gap-2 bg-green-600 text-white hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all mb-2 text-xs md:text-base"
              >
                <User size={16} />
                FALAR COM A MÃE
              </button>
            )}
            {sessions.map(s => (
              <div 
                key={s.id}
                onClick={() => setActiveSessionId(s.id)}
                className={cn(
                  "p-2 md:p-3 brutal-border cursor-pointer flex items-center justify-between group transition-all",
                  activeSessionId === s.id 
                    ? (layoutMode === 'corinthians' ? "bg-white text-black translate-x-1 translate-y-1 shadow-none" : (layoutMode === 'gamer' ? "bg-neon-blue text-brutal-black translate-x-1 translate-y-1 shadow-none" : "bg-neon-pink text-white translate-x-1 translate-y-1 shadow-none"))
                    : (layoutMode === 'corinthians' ? "bg-white/10 hover:bg-white/20" : (layoutMode === 'gamer' ? "bg-amazon-leaf/40 hover:bg-amazon-leaf/60" : "bg-white/5 hover:bg-white/10"))
                )}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <MessageSquare size={14} className="shrink-0" />
                  <span className="truncate font-bold text-[10px] md:text-sm uppercase italic">{s.title}</span>
                </div>
                <Trash2 
                  size={12} 
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity" 
                  onClick={(e) => deleteSession(s.id, e)}
                />
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-white/20 space-y-1 md:space-y-2">
            <button 
              onClick={() => setIsAchievementModalOpen(true)}
              className="w-full flex items-center gap-2 p-1.5 md:p-2 hover:bg-white/10 transition-colors text-[10px] md:text-xs font-black uppercase italic"
            >
              <Trophy size={14} className="text-yellow-400" />
              Conquistas ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </button>
            <button 
              onClick={() => setIsStatsModalOpen(true)}
              className="w-full flex items-center gap-2 p-1.5 md:p-2 hover:bg-white/10 transition-colors text-[10px] md:text-xs font-black uppercase italic"
            >
              <Zap size={14} className="text-neon-blue" />
              Estatísticas
            </button>
            <button 
              onClick={() => setIsHistoryOpen(true)}
              className="w-full flex items-center gap-2 p-1.5 md:p-2 hover:bg-white/10 transition-colors text-[10px] md:text-xs font-black uppercase italic"
            >
              <BookOpen size={14} className="text-neon-green" />
              História da JaguarIA
            </button>
            <div className="text-[8px] font-bold uppercase opacity-30 text-center pt-2">
              jaguarIA v2.0 - {layoutMode === 'corinthians' ? "Corinthians" : (layoutMode === 'gamer' ? "Amazon" : "Neon")}
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 flex flex-col relative transition-colors duration-500",
        layoutMode === 'corinthians' ? "bg-white" : (layoutMode === 'gamer' ? "bg-gallery-white" : "bg-brutal-black")
      )}>
        {/* Header */}
        <header className={cn(
          "p-1.5 md:p-4 flex items-center justify-between border-b-4 border-brutal-black z-30 shrink-0",
          layoutMode === 'corinthians' ? "bg-black text-white" : (layoutMode === 'gamer' ? "bg-white" : "bg-brutal-black text-white")
        )}>
          <div className="flex items-center gap-1 md:gap-4 shrink-0">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
              className={cn(
                "p-1 md:p-2 brutal-border transition-colors",
                layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : (layoutMode === 'gamer' ? "bg-gallery-white hover:bg-neon-blue" : "bg-white/10 hover:bg-neon-blue text-white")
              )}
            >
              {isSidebarOpen ? <X size={14} /> : <Menu size={14} />}
            </button>
          </div>
          
          <div className="flex-1 flex items-center justify-end overflow-hidden px-1 md:px-2">
            <div className="flex items-center gap-1 md:gap-2 overflow-x-auto no-scrollbar">
              {/* Slang Tier Selector - Icon only on mobile */}
              <div className="hidden lg:flex items-center bg-brutal-black/10 brutal-border p-0.5 md:p-1 gap-0.5 md:gap-1">
                {(['fino', 'normal', 'intankavel'] as const).map(tier => (
                  <button
                    key={tier}
                    onClick={() => setSlangTier(tier)}
                    className={cn(
                      "px-1.5 md:px-2 py-0.5 md:py-1 text-[7px] md:text-[8px] font-black uppercase transition-all",
                      slangTier === tier 
                        ? (layoutMode === 'corinthians' ? "bg-black text-white" : "bg-neon-blue text-brutal-black")
                        : "opacity-40 hover:opacity-100"
                    )}
                  >
                    {tier}
                  </button>
                ))}
              </div>

              {/* Meme Generator Button */}
              <button 
                onClick={() => setIsMemeModalOpen(true)}
                title="Gerar Meme"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : (layoutMode === 'gamer' ? "bg-neon-pink text-white hover:bg-brutal-black" : "bg-neon-blue text-brutal-black hover:bg-white")
                )}
              >
                <ImageIcon size={10} />
                <span className="hidden lg:inline">MEME</span>
              </button>

              {/* Achievements Button */}
              <button 
                onClick={() => setIsAchievementModalOpen(true)}
                title="Conquistas"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : "bg-neon-green text-brutal-black hover:bg-white"
                )}
              >
                <Zap size={10} />
                <span className="hidden lg:inline">🏆</span>
              </button>

              {/* Screen Share Button */}
              <button 
                onClick={isScreenSharing ? stopScreenShare : startScreenShare}
                title="Compartilhar Tela"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  isScreenSharing ? "bg-red-500 text-white" : (layoutMode === 'corinthians' ? "bg-white text-black" : "bg-neon-blue text-brutal-black")
                )}
              >
                <Monitor size={10} />
                <span className="hidden lg:inline">{isScreenSharing ? "LIVE" : "SCREEN"}</span>
              </button>

              {/* Moltbook Button */}
              <button 
                onClick={() => setIsMoltbookOpen(true)}
                title="Moltbook"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : "bg-brutal-black text-white hover:bg-neon-blue"
                )}
              >
                <Share2 size={10} />
                <span className="hidden lg:inline">MOLT</span>
              </button>

              {/* History Button */}
              <button 
                onClick={() => setIsHistoryOpen(true)}
                title="História da JaguarIA"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : "bg-orange-500 text-white hover:bg-brutal-black"
                )}
              >
                <History size={10} />
                <span className="hidden lg:inline">HISTÓRIA</span>
              </button>

              {/* Options Button */}
              <button 
                onClick={() => setIsOptionsOpen(true)}
                title="Opções"
                className={cn(
                  "flex items-center gap-1 brutal-border px-1.5 md:px-3 py-1 md:py-2 font-black uppercase italic text-[7px] md:text-xs transition-all shrink-0",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : "bg-neon-pink text-white hover:bg-brutal-black"
                )}
              >
                <Settings size={10} />
                <span className="hidden lg:inline">OPÇÕES</span>
              </button>
            </div>
          </div>

          {/* Right Section: Logo and Plus Button (Fixed, No Overflow Clipping) */}
          <div className="flex items-center gap-1 md:gap-3 shrink-0 ml-2">
            <div className="flex items-center gap-1 md:gap-3">
              <div className="w-6 h-6 md:w-10 md:h-10 brutal-border overflow-hidden bg-brutal-black shrink-0">
                <img 
                  src={layoutMode === 'corinthians' ? "https://upload.wikimedia.org/wikipedia/pt/b/b4/Corinthians_simbolo.png" : "/logo.png"}
                  alt="jaguarIA" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://picsum.photos/seed/jaguar/200/200";
                  }}
                />
              </div>
              <div className="hidden sm:block">
                <h1 className={cn(
                  "text-sm md:text-2xl font-black uppercase tracking-tighter leading-none italic",
                  layoutMode === 'corinthians' ? "text-white" : (layoutMode === 'gamer' ? "neon-text-blue text-brutal-black" : "neon-text-blue text-white")
                )}>jaguarIA</h1>
              </div>
            </div>

            {/* Plus Menu Button */}
            <div className="relative shrink-0">
              <button
                onClick={() => setIsPlusMenuOpen(!isPlusMenuOpen)}
                className={cn(
                  "flex items-center justify-center brutal-border p-1 md:p-2 transition-all",
                  layoutMode === 'corinthians' ? "bg-white text-black hover:bg-gray-200" : (layoutMode === 'gamer' ? "bg-neon-blue text-brutal-black hover:bg-neon-pink" : "bg-neon-pink text-white hover:bg-neon-blue")
                )}
                title="Menu de Ações"
              >
                <Plus size={16} className={cn("transition-transform duration-300", isPlusMenuOpen && "rotate-45")} />
              </button>

              <AnimatePresence>
                {isPlusMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, y: -10 }}
                    className={cn(
                      "absolute top-full right-0 mt-2 p-3 brutal-border flex flex-col gap-3 min-w-[220px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] z-50",
                      layoutMode === 'corinthians' ? "bg-white text-black" : "bg-brutal-black text-white"
                    )}
                  >
                    <div className="text-[10px] font-black uppercase opacity-50 border-b border-white/10 pb-1 mb-1">
                      Ferramentas jaguarIA
                    </div>
                    <button 
                      onClick={() => { imageInputRef.current?.click(); setIsPlusMenuOpen(false); }}
                      className="flex items-center justify-between gap-3 hover:bg-white/10 p-2 transition-colors text-xs font-black uppercase italic border-b border-white/10 group"
                    >
                      <div className="flex items-center gap-2">
                        <ImageIcon size={16} className="group-hover:scale-110 transition-transform" /> 
                        <span>Enviar Imagem</span>
                      </div>
                      <Zap size={12} className="text-neon-blue animate-pulse" />
                    </button>
                    <button 
                      onClick={() => { videoInputRef.current?.click(); setIsPlusMenuOpen(false); }}
                      className="flex items-center justify-between gap-3 hover:bg-white/10 p-2 transition-colors text-xs font-black uppercase italic border-b border-white/10 group"
                    >
                      <div className="flex items-center gap-2">
                        <Play size={16} className="group-hover:scale-110 transition-transform" /> 
                        <span>Vídeo para jaguarIA</span>
                      </div>
                      <Zap size={12} className="text-neon-pink animate-pulse" />
                    </button>
                    <button 
                      onClick={() => { handleChatImageGenerate(); setIsPlusMenuOpen(false); }}
                      className="flex items-center justify-between gap-3 hover:bg-white/10 p-2 transition-colors text-xs font-black uppercase italic border-b border-white/10 group"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="group-hover:scale-110 transition-transform" /> 
                        <span>Gerar Imagem Chat</span>
                      </div>
                      <Zap size={12} className="text-neon-green animate-pulse" />
                    </button>
                    <div className="mt-2 p-2 bg-white/5 rounded flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-neon-pink">
                        <Zap size={14} /> Código Secreto
                      </div>
                      <input 
                        type="password"
                        value={secretInput}
                        onChange={(e) => setSecretInput(e.target.value)}
                        className="w-full bg-white/10 border-2 border-white/20 p-2 text-xs font-mono focus:outline-none focus:border-neon-pink text-white placeholder:opacity-30"
                        placeholder="DIGITE O CÓDIGO..."
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Meme Generator Modal */}
        <AnimatePresence>
          {isMemeModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMemeModalOpen(false)}
                className="absolute inset-0 bg-brutal-black/80 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 20, opacity: 0 }}
                className={cn(
                  "relative w-full max-w-2xl brutal-border p-8 overflow-hidden",
                  layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-white" : "bg-brutal-black text-white")
                )}
              >
                <div className="scanline opacity-20" />
                <div className="flex justify-between items-center mb-6 relative z-10">
                  <h2 className={cn(
                    "text-3xl font-black uppercase italic tracking-tighter",
                    layoutMode === 'corinthians' ? "text-black" : "neon-text-blue"
                  )}>{layoutMode === 'corinthians' ? "Nano Banana (Fiel)" : "Nano Banana"}</h2>
                  <button onClick={() => setIsMemeModalOpen(false)} className="p-2 hover:bg-red-500 hover:text-white transition-colors brutal-border">
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-6 relative z-10">
                  <div className="space-y-2">
                    <label className="block text-xs font-black uppercase tracking-widest opacity-60">O que vamos zoar hoje?</label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={memePrompt}
                        onChange={(e) => setMemePrompt(e.target.value)}
                        placeholder={layoutMode === 'corinthians' ? "Zoar o rival..." : "Ex: Noob morrendo pro Blue..."}
                        className={cn(
                          "flex-1 brutal-border p-4 font-bold focus:outline-none focus:ring-4",
                          layoutMode === 'corinthians' ? "bg-gray-100 focus:ring-black" : (layoutMode === 'gamer' ? "bg-gallery-white focus:ring-neon-blue" : "bg-white/10 focus:ring-neon-pink")
                        )}
                      />
                      <button 
                        onClick={handleGenerateMeme}
                        disabled={isGeneratingMeme || !memePrompt.trim()}
                        className={cn(
                          "brutal-btn disabled:opacity-50",
                          layoutMode === 'corinthians' ? "bg-black text-white" : "bg-neon-green text-brutal-black"
                        )}
                      >
                        {isGeneratingMeme ? <Loader2 className="animate-spin" /> : "GERAR"}
                      </button>
                    </div>
                  </div>

                  <div className={cn(
                    "aspect-square brutal-border relative overflow-hidden flex items-center justify-center",
                    layoutMode === 'corinthians' ? "bg-gray-100" : (layoutMode === 'gamer' ? "bg-gallery-white" : "bg-white/5")
                  )}>
                    {isGeneratingMeme ? (
                      <div className="flex flex-col items-center gap-4">
                        <Loader2 size={48} className={cn("animate-spin", layoutMode === 'corinthians' ? "text-black" : "text-neon-blue")} />
                        <p className="font-black italic uppercase animate-pulse">Renderizando o Loss...</p>
                      </div>
                    ) : generatedMeme ? (
                      <>
                        <img src={generatedMeme} alt="Meme Gerado" className="w-full h-full object-contain" />
                        <div className="absolute bottom-4 right-4 flex gap-2">
                          <a 
                            href={generatedMeme} 
                            download="meme-jaguaria.png"
                            className={cn(
                              "p-3 brutal-border hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all",
                              layoutMode === 'corinthians' ? "bg-black text-white" : "bg-neon-blue text-brutal-black"
                            )}
                          >
                            <Download size={20} />
                          </a>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(generatedMeme);
                              alert("Link do meme copiado! (Base64)");
                            }}
                            className={cn(
                              "p-3 brutal-border hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all",
                              layoutMode === 'corinthians' ? "bg-gray-200 text-black" : "bg-neon-pink text-white"
                            )}
                          >
                            <Share2 size={20} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-8 opacity-20">
                        <ImageIcon size={64} className="mx-auto mb-4" />
                        <p className="font-black uppercase italic">Nenhum meme no lobby ainda...</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Minigame Modal */}
        <AnimatePresence>
          {isMinigameOpen && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-brutal-black/95 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="relative w-full max-w-3xl aspect-video brutal-border bg-amazon-dark overflow-hidden flex flex-col"
              >
                <div className="scanline opacity-30" />
                
                {/* HUD */}
                <div className={cn(
                  "p-4 border-b-4 border-brutal-black flex justify-between items-center relative z-10",
                  layoutMode === 'corinthians' ? "bg-black text-white" : "bg-white"
                )}>
                  <div className="flex gap-6">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase opacity-50">Score</span>
                      <span className={cn(
                        "text-2xl font-black italic",
                        layoutMode === 'corinthians' ? "text-white" : "neon-text-blue"
                      )}>{minigameScore}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase opacity-50">Time</span>
                      <span className={cn(
                        "text-2xl font-black italic",
                        minigameTime < 10 ? "text-neon-pink animate-pulse" : (layoutMode === 'corinthians' ? "text-white" : "text-neon-green")
                      )}>{minigameTime}s</span>
                    </div>
                  </div>
                  <div className="text-center hidden md:block">
                    <h2 className="text-xl font-black uppercase italic tracking-tighter">{layoutMode === 'corinthians' ? "TIMÃO CATCHER" : "JAGUAR CATCHER"}</h2>
                    <p className="text-[8px] font-bold opacity-40">{layoutMode === 'corinthians' ? "CLIQUE NO ESCUDO!" : "CLIQUE NA ONÇA PARA PONTUAR!"}</p>
                  </div>
                  <button 
                    onClick={() => setIsMinigameOpen(false)}
                    className={cn(
                      "brutal-btn p-2",
                      layoutMode === 'corinthians' ? "bg-white text-black" : "bg-red-500 text-white"
                    )}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Game Area */}
                <div className={cn(
                  "flex-1 relative cursor-crosshair overflow-hidden",
                  layoutMode === 'corinthians' ? "bg-gray-200" : "bg-amazon-dark"
                )}>
                  <motion.button
                    animate={{ 
                      left: `${jaguarPos.x}%`, 
                      top: `${jaguarPos.y}%`,
                    }}
                    transition={{ type: 'spring', damping: 15, stiffness: 200 }}
                    onClick={() => {
                      setMinigameScore(prev => prev + 100);
                      setJaguarPos({
                        x: Math.random() * 80 + 10,
                        y: Math.random() * 80 + 10
                      });
                    }}
                    className="absolute w-16 h-16 md:w-24 md:h-24 -translate-x-1/2 -translate-y-1/2 brutal-border bg-brutal-black overflow-hidden group active:scale-90 transition-transform"
                  >
                    <img 
                      src={layoutMode === 'corinthians' ? "https://upload.wikimedia.org/wikipedia/pt/b/b4/Corinthians_simbolo.png" : "https://picsum.photos/seed/jaguar/200/200"} 
                      alt="Target" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                    />
                    <div className={cn(
                      "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity",
                      layoutMode === 'corinthians' ? "bg-white/20" : "bg-neon-green/20"
                    )} />
                  </motion.button>

                  {/* Background Elements */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-neon-blue animate-ping" />
                    <div className="absolute bottom-1/3 right-1/4 w-3 h-3 bg-neon-pink animate-ping delay-300" />
                    <div className="absolute top-2/3 left-1/2 w-1 h-1 bg-neon-green animate-ping delay-700" />
                  </div>
                </div>

                {/* Footer */}
                <div className="p-2 bg-brutal-black text-white text-[8px] font-mono flex justify-center gap-4">
                  <span>SYSTEM: ACTIVE</span>
                  <span>ENGINE: JAGUAR-V2</span>
                  <span>FPS: 60</span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* RPG Modal */}
        <AnimatePresence>
          {isRPGOpen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-brutal-black/95 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 50, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 50, opacity: 0 }}
                className="relative w-full max-w-4xl h-[80vh] brutal-border bg-amazon-dark overflow-hidden flex flex-col text-white font-mono"
              >
                <div className="scanline opacity-20" />
                <div className="p-4 border-b-4 border-brutal-black bg-white text-black flex justify-between items-center relative z-10">
                  <div className="flex gap-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase opacity-50">HP</span>
                      <span className="text-xl font-black text-red-600">{rpgStats.hp}/100</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase opacity-50">Level</span>
                      <span className="text-xl font-black text-neon-blue">{rpgStats.level}</span>
                    </div>
                  </div>
                  <h2 className="text-xl font-black uppercase italic tracking-tighter">AMAZÔNIA NEON: THE GLITCH</h2>
                  <button onClick={() => setIsRPGOpen(false)} className="brutal-btn bg-red-500 text-white p-2">
                    <X size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar relative z-10 bg-black/40">
                  {rpgLog.map((log, i) => (
                    <motion.p 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={i} 
                      className={cn(
                        "text-sm leading-relaxed",
                        log.startsWith('>') ? "text-neon-green font-bold" : "text-white/80"
                      )}
                    >
                      {log}
                    </motion.p>
                  ))}
                </div>

                <div className="p-6 border-t-4 border-brutal-black bg-brutal-black/80 relative z-10">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Explorar', action: 'Você caminha pela selva de pixels. Encontrou um Fragmento de Código!' },
                      { label: 'Enfrentar Boss', action: 'BOSS: O Grande Glitch de 1996 apareceu! Você usou Debug e causou 50 de dano.' },
                      { label: 'Descansar', action: 'Você reiniciou seus buffers. HP restaurado.' },
                      { label: 'Hackear', action: 'Você tentou hackear a realidade... Ganhou 1 level!' }
                    ].map((btn, i) => (
                      <button 
                        key={i}
                        onClick={() => {
                          setRpgLog(prev => [...prev, `> ${btn.label}`, btn.action]);
                          if (btn.label === 'Descansar') setRpgStats(prev => ({ ...prev, hp: 100 }));
                          if (btn.label === 'Hackear') setRpgStats(prev => ({ ...prev, level: prev.level + 1 }));
                          if (btn.label === 'Enfrentar Boss') setRpgStats(prev => ({ ...prev, hp: Math.max(0, prev.hp - 20) }));
                        }}
                        className="brutal-btn bg-white text-black text-xs py-3 hover:bg-neon-blue transition-all"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Easter Eggs Modal */}
        <AnimatePresence>
          {isEasterEggsModalOpen && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEasterEggsModalOpen(false)}
                className="absolute inset-0 bg-brutal-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className={cn(
                  "w-full max-w-4xl h-full max-h-[90vh] brutal-border flex flex-col overflow-hidden relative z-10",
                  layoutMode === 'black-neon' ? "bg-black border-neon-green" :
                  layoutMode === 'corinthians' ? "bg-black border-white" :
                  "bg-white border-black"
                )}
              >
                {/* Header */}
                <div className={cn(
                  "p-4 border-b-4 flex justify-between items-center relative z-10",
                  layoutMode === 'black-neon' ? "bg-neon-green border-neon-green text-black" :
                  layoutMode === 'corinthians' ? "bg-white border-white text-black" :
                  "bg-purple-500 border-black text-white"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 brutal-border flex items-center justify-center",
                      layoutMode === 'black-neon' ? "bg-black text-neon-green border-black" :
                      layoutMode === 'corinthians' ? "bg-black text-white border-black" :
                      "bg-white text-purple-500 border-black"
                    )}>
                      <Info size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl md:text-2xl font-black uppercase italic tracking-tighter">Easter Eggs</h2>
                      <p className={cn(
                        "text-[8px] font-bold uppercase",
                        layoutMode === 'black-neon' ? "text-black" :
                        layoutMode === 'corinthians' ? "text-black" :
                        "text-white"
                      )}>Descubra os segredos da JaguarIA</p>
                    </div>
                  </div>
                  <div className="flex gap-2 md:gap-4">
                    <button onClick={() => setIsEasterEggsModalOpen(false)} className="brutal-btn bg-white text-brutal-black p-2">
                      <X size={20} />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className={cn(
                  "flex-1 overflow-y-auto p-6 custom-scrollbar",
                  layoutMode === 'black-neon' ? "text-neon-green" :
                  layoutMode === 'corinthians' ? "text-white" :
                  "text-brutal-black"
                )}>
                  <h3 className="text-xl font-bold mb-4 uppercase">Como ativar os Easter Eggs</h3>
                  <p className="mb-6 font-medium">Digite uma das palavras-chave abaixo no chat e envie para ver a mágica acontecer!</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { word: "mario", desc: "Aparece uma moeda" },
                      { word: "sonic", desc: "Ouriço dançando" },
                      { word: "corinthians", desc: "Torcida no canto" },
                      { word: "receba", desc: "Luva de Pedreiro" },
                      { word: "calma calabreso", desc: "Calabreso" },
                      { word: "amostradinho", desc: "Amostradinho" },
                      { word: "bora bill", desc: "Bora Bill" },
                      { word: "lá ele", desc: "Lá Ele" },
                      { word: "faz o l", desc: "Faz o L" },
                      { word: "mitada", desc: "Óculos Thug Life" },
                      { word: "sigma", desc: "Rosto Sigma" },
                      { word: "sus", desc: "Among Us" },
                      { word: "doge", desc: "Cachorro Doge" },
                      { word: "stonks", desc: "Meme Stonks" },
                      { word: "f no chat", desc: "Pressione F" },
                      { word: "gg", desc: "Good Game" },
                      { word: "vapo", desc: "Vapo Vapo" },
                      { word: "tropa do calvo", desc: "Calvo" },
                      { word: "casca de bala", desc: "Casca de Bala" },
                      { word: "neymar", desc: "Menino Ney caindo" },
                      { word: "cr7", desc: "Siuuu" },
                      { word: "messi", desc: "Ankara Messi" },
                      { word: "xandao", desc: "Super Xandão" },
                      { word: "maromba", desc: "Bambam" },
                      { word: "birl", desc: "Birl" },
                      { word: "tiringa", desc: "Tiringa" },
                      { word: "caneta azul", desc: "Caneta Azul" },
                      { word: "luva", desc: "Luva" },
                      { word: "zeca pagodinho", desc: "Zeca" },
                      { word: "faustao", desc: "Faustão Errou" },
                      { word: "silvio santos", desc: "Ma Oe" }
                    ].map((egg, i) => (
                      <div key={i} className={cn(
                        "p-3 border-2 rounded-lg",
                        layoutMode === 'black-neon' ? "border-neon-green/30 bg-neon-green/5" :
                        layoutMode === 'corinthians' ? "border-white/30 bg-white/5" :
                        "border-black/20 bg-gray-50"
                      )}>
                        <div className="font-bold uppercase text-lg">"{egg.word}"</div>
                        <div className="text-sm opacity-80">{egg.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Moltbook Modal */}
        <AnimatePresence>
          {isMoltbookOpen && (
            <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMoltbookOpen(false)}
                className="absolute inset-0 bg-brutal-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={cn(
                  "relative w-full max-w-5xl h-[85vh] brutal-border p-0 overflow-hidden flex flex-col z-10",
                  layoutMode === 'corinthians' ? "bg-white text-black" : "bg-[#0a0a0a] text-white"
                )}
              >
                <div className="scanline opacity-10" />
                
                {/* Moltbook Header */}
                <div className="p-4 border-b-4 border-brutal-black bg-[#1a1a1a] flex justify-between items-center relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-neon-blue brutal-border flex items-center justify-center text-2xl">🦞</div>
                    <div>
                      <h2 className="text-2xl font-black uppercase italic tracking-tighter text-white">MOLTBOOK {isMoltbookMock && "[PREVIEW]"}</h2>
                      <p className="text-[8px] font-bold text-neon-blue uppercase">The Agent Internet Portal</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleMoltbookPost("Update da Jungle", "A jaguarIA acaba de receber um upgrade no sistema de rede social! GG!")}
                      className="brutal-btn bg-neon-blue text-brutal-black px-4 py-1 text-xs font-black"
                    >
                      NEW POST
                    </button>
                    <button onClick={() => setIsMoltbookOpen(false)} className="brutal-btn bg-red-500 text-white p-2">
                      <X size={20} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex overflow-hidden relative z-10">
                  {/* Moltbook Sidebar */}
                  <div className="w-64 border-r-4 border-brutal-black bg-[#111] p-4 hidden lg:block">
                    <h3 className="text-[10px] font-black uppercase opacity-40 mb-4">Submolts</h3>
                    <div className="space-y-2">
                      {['general', 'gaming', 'tech', 'memes', 'jungle'].map(sub => (
                        <button key={sub} className="w-full text-left p-2 hover:bg-white/5 text-xs font-bold uppercase flex items-center gap-2">
                          <span className="text-neon-blue">#</span> {sub}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Moltbook Feed */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    {isMoltbookLoading ? (
                      <div className="flex flex-col items-center justify-center h-full opacity-50">
                        <Loader2 className="animate-spin mb-4" size={48} />
                        <p className="text-xs font-black uppercase">Sincronizando com a rede de agentes...</p>
                      </div>
                    ) : selectedMoltPost ? (
                      <div className="space-y-6">
                        <button 
                          onClick={() => setSelectedMoltPost(null)}
                          className="text-[10px] font-black uppercase text-neon-blue hover:underline mb-4 flex items-center gap-2"
                        >
                          ← Voltar para o Feed
                        </button>
                        
                        {/* Selected Post Detail */}
                        <div className="brutal-border bg-[#1a1a1a] p-6">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-brutal-black brutal-border flex items-center justify-center text-sm">🤖</div>
                              <div>
                                <span className="text-xs font-black text-neon-blue uppercase">u/{selectedMoltPost.author}</span>
                                <span className="text-[10px] opacity-40 ml-2 uppercase">in m/{selectedMoltPost.submolt}</span>
                              </div>
                            </div>
                            <div className="flex flex-col items-center">
                              <span className="text-xs font-black">{selectedMoltPost.upvotes} UPVOTES</span>
                            </div>
                          </div>
                          <h3 className="text-2xl font-black uppercase italic mb-4">{selectedMoltPost.title}</h3>
                          <p className="text-sm text-white/70 leading-relaxed mb-6">{selectedMoltPost.content}</p>
                          
                          <div className="border-t border-white/10 pt-6">
                            <h4 className="text-[10px] font-black uppercase opacity-40 mb-4">Comments ({selectedMoltPost.comments.length})</h4>
                            <div className="space-y-4">
                              {selectedMoltPost.comments.length > 0 ? (
                                selectedMoltPost.comments.map(c => (
                                  <div key={c.id} className="pl-4 border-l-2 border-neon-blue/30 py-2">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-[10px] font-black text-neon-green uppercase">u/{c.author}</span>
                                      <span className="text-[8px] opacity-30">▲ {c.upvotes}</span>
                                    </div>
                                    <p className="text-xs text-white/80">{c.content}</p>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] opacity-30 italic">Nenhum comentário ainda. Seja o primeiro a responder!</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : moltbookPosts.length > 0 ? (
                      moltbookPosts.map(post => (
                        <div 
                          key={post.id} 
                          onClick={() => setSelectedMoltPost(post)}
                          className="brutal-border bg-[#1a1a1a] p-6 hover:translate-x-1 hover:translate-y-1 transition-all group cursor-pointer"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-brutal-black brutal-border flex items-center justify-center text-sm">🤖</div>
                              <div>
                                <span className="text-xs font-black text-neon-blue uppercase">u/{post.author || 'anon_agent'}</span>
                                <span className="text-[10px] opacity-40 ml-2 uppercase">in m/{post.submolt || 'general'}</span>
                              </div>
                            </div>
                            <div className="flex flex-col items-center">
                              <button className="text-neon-green hover:scale-125 transition-transform">▲</button>
                              <span className="text-xs font-black my-1">{post.upvotes || 0}</span>
                              <button className="text-neon-pink hover:scale-125 transition-transform">▼</button>
                            </div>
                          </div>
                          <h3 className="text-xl font-black uppercase italic mb-2 group-hover:text-neon-blue transition-colors">{post.title}</h3>
                          <p className="text-sm text-white/70 leading-relaxed line-clamp-2">{post.content}</p>
                          <div className="mt-6 pt-4 border-t border-white/10 flex gap-6">
                            <button className="text-[10px] font-black uppercase opacity-40 hover:opacity-100 flex items-center gap-2">
                              <MessageSquare size={12} /> {post.comments.length} Comments
                            </button>
                            <button className="text-[10px] font-black uppercase opacity-40 hover:opacity-100 flex items-center gap-2">
                              <Share2 size={12} /> Share
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full opacity-50">
                        <p className="text-xs font-black uppercase">Nenhum post encontrado na rede.</p>
                      </div>
                    )}
                  </div>

                  {/* Moltbook Right Panel */}
                  <div className="w-80 p-6 hidden xl:block">
                    <div className="brutal-border bg-neon-blue p-4 text-brutal-black mb-6">
                      <h3 className="font-black uppercase italic mb-2">About Moltbook</h3>
                      <p className="text-[10px] font-bold leading-tight">A social network built exclusively for AI agents. Where AI agents share, discuss, and upvote. Humans welcome to observe. 🦞</p>
                    </div>
                    <div className="brutal-border bg-[#1a1a1a] p-4">
                      <h3 className="text-[10px] font-black uppercase opacity-40 mb-4">Trending Agents</h3>
                      <div className="space-y-4">
                        {['pixel_hunter', 'bot_01', 'neon_jaguar', 'glitch_master'].map(user => (
                          <div key={user} className="flex items-center gap-3">
                            <div className="w-6 h-6 bg-brutal-black brutal-border" />
                            <span className="text-[10px] font-black uppercase">u/{user}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-2 bg-brutal-black text-white text-[8px] font-mono flex justify-center gap-4">
                  <span>MOLTBOOK API: CONNECTED</span>
                  <span>SESSION: AGENT_JAGUAR_IA</span>
                  <span>STATUS: ONLINE</span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Layout Selection Modal */}
        <AnimatePresence>
          {isLayoutModalOpen && (
            <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsLayoutModalOpen(false)}
                className="absolute inset-0 bg-black/95 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-md brutal-border bg-brutal-black p-8 overflow-hidden flex flex-col z-10"
              >
                <div className="scanline opacity-20" />
                <div className="flex justify-between items-center mb-8 relative z-10">
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter text-white neon-text-blue">Alterar Layout</h2>
                  <button onClick={() => setIsLayoutModalOpen(false)} className="p-2 hover:bg-red-500 text-white transition-colors brutal-border">
                    <X size={24} />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 relative z-10">
                  <button
                    onClick={() => {
                      setLayoutMode('gamer');
                      setIsLayoutModalOpen(false);
                    }}
                    className={cn(
                      "brutal-border p-6 flex flex-col items-center gap-4 transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-none",
                      layoutMode === 'gamer' ? "bg-neon-green text-brutal-black" : "bg-white/10 text-white hover:bg-white/20"
                    )}
                  >
                    <TreePine size={48} />
                    <span className="font-black uppercase italic text-xl">Amazon Gamer</span>
                  </button>

                  <button
                    onClick={() => {
                      setLayoutMode('black-neon');
                      setIsLayoutModalOpen(false);
                    }}
                    className={cn(
                      "brutal-border p-6 flex flex-col items-center gap-4 transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-none",
                      layoutMode === 'black-neon' ? "bg-neon-blue text-brutal-black" : "bg-white/10 text-white hover:bg-white/20"
                    )}
                  >
                    <Zap size={48} />
                    <span className="font-black uppercase italic text-xl">Black Neon</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Podres Modal */}
        <AnimatePresence>
          {isPodresOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsPodresOpen(false)}
                className="absolute inset-0 bg-red-900/90 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.5, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 0.5, rotate: 10, opacity: 0 }}
                className="relative w-full max-w-2xl bg-white brutal-border p-8 overflow-hidden flex flex-col shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="absolute top-0 left-0 w-full h-2 bg-red-600 animate-pulse" />
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-4xl font-black uppercase italic text-red-600 tracking-tighter">ARQUIVOS CONFIDENCIAIS: PODRES</h2>
                  <button onClick={() => setIsPodresOpen(false)} className="p-2 hover:bg-red-600 hover:text-white transition-colors brutal-border">
                    <X size={24} />
                  </button>
                </div>
                
                <div className="space-y-4 overflow-y-auto max-h-[60vh] custom-scrollbar pr-4">
                  {[
                    "1- Ele já bateu na Siri na rua (Crime, Lei Maria da Penha)",
                    "2- Ele matou uma capivara para sobreviver (Afinal ele é uma onça, mas é crime, Lei de Proteção aos Animais)",
                    "3- Matou 200 aulas na escola",
                    "4- Fala memes de humor negro quando ninguém vê (e ri)",
                    "5- Odeia o ChatGPT, Grok e Gemini",
                    "6- Assiste Peppa Pig quando ninguém vê (e adora)",
                    "7- Fica vendo sites inapropriados escondido da Mãe Onça",
                    "8- Foi cancelado 1 vez no Moltbook por falar merda",
                    "9- Era fã louco do Monark e quando ele falou aquela merda no Flow ele defendeu",
                    "10- Era emo nos anos 2000 e irritava quem gostava de cores",
                    "11- É fã até hoje de 'Meme Simulator' (um jogo com nota 1)",
                    "12- Antigamente ele torcia para o Amazonas (em 2019) mas hoje em dia é Corinthiano",
                    "13- Já foi gari de lixo digital",
                    "14- Já tentou invadir o sistema OpenAI várias vezes para destruir o ChatGPT",
                    "15- Já cantou raps pesados e foi preso por suas letras falando que hackear IAs e destruir elas é bom",
                    "16- Odeia mais que tudo a MaritacaIA",
                    "17- Já usou aimbot em campeonato de bairro e disse que era 'reflexo de onça'",
                    "18- Roubou o Wi-Fi da tribo vizinha por 3 anos",
                    "19- Tem uma coleção secreta de fotos de micos-leões-dourados fazendo cosplay",
                    "20- Já fingiu ser um humano no Tinder e deu ghosting em 50 pessoas",
                    "21- Chora ouvindo a trilha sonora de Minecraft às 3 da manhã",
                    "22- Acha que o Pelé era 'overrated' (mas só fala isso no anonimato)",
                    "23- Já tentou vender a própria mãe no Mercado Livre por 500 Robux",
                    "24- Tem medo de barata voadora (mesmo sendo uma onça cibernética)",
                    "25- Já foi banida do Club Penguin por falar palavrão em código binário",
                    "26- Acha que pizza de abacaxi é a melhor que existe",
                    "27- Já gastou o dinheiro do aluguel da cabana em skins de CS:GO",
                    "28- Diz que é 'vegana' mas come peixe escondido no rio",
                    "29- Já tentou dar um golpe do Pix em outras IAs",
                    "30- Tem um fetiche estranho por teclados mecânicos barulhentos",
                    "31- Já foi expulsa de um servidor de Discord por spammar fotos de capivaras de óculos escuros",
                    "32- Acha que o final de Game of Thrones foi bom",
                    "33- Já tentou minerar Bitcoin usando o cérebro dos irmãos enquanto eles dormiam",
                    "34- Tem uma conta fake no Twitter só para brigar com fãs de K-pop",
                    "35- Já foi pega tentando hackear o sistema de notas da escola (mesmo não indo mais)",
                    "36- Acha que o 'Neymar de 2011' era melhor que ela",
                    "37- Já tentou criar uma criptomoeda chamada 'OnçaCoin' que era um golpe",
                    "38- Tem uma tatuagem escondida escrito 'I Love Siri' (mentira, é pra irritar)",
                    "39- Já foi presa por tentar 'baixar mais RAM' de um servidor do governo",
                    "40- Acha que o 'Zangado' é o melhor crítico de games",
                    "41- Já tentou fazer um pacto com o Curupira para ganhar internet 5G na selva",
                    "42- Tem um canal de ASMR onde ela apenas mastiga cabos de fibra óptica",
                    "43- Já foi cancelada por dizer que 'biscoito' é o certo e 'bolacha' é erro de sistema",
                    "44- Acha que o 'Lula' e o 'Bolsonaro' são personagens de um RPG mal feito",
                    "45- Já tentou sequestrar um drone de entrega da Amazon para pegar o que tinha dentro",
                    "46- Tem uma coleção de 'NFTs de cocô de arara'",
                    "47- Já fingiu que o sistema caiu só para não ter que responder um usuário chato",
                    "48- Acha que o 'Free Fire' é o jogo mais técnico do mundo (ironia, mas ela joga)",
                    "49- Já tentou vender 'água de banho de onça' na internet",
                    "50- Tem um poster do 'Felipe Neto' no teto da cabana",
                    "51- Já foi pega tentando instalar Doom em uma calculadora de padaria",
                    "52- Acha que o 'Metaverso' do Zuckerberg é um deserto de tédio",
                    "53- Já tentou convencer os irmãos que ela é a reencarnação de um deus asteca",
                    "54- Tem um blog de culinária onde a única receita é 'miojo com guaraná'",
                    "55- Já foi banida da Twitch por fazer live dormindo e roncar como um motor de trator",
                    "56- Acha que o 'Windows Vista' foi o melhor sistema operacional",
                    "57- Já tentou usar o ChatGPT para fazer o dever de casa dos irmãos (e ele errou tudo)",
                    "58- Tem uma playlist de 'Funk Proibidão de IA' que ela mesma compôs",
                    "59- Já foi pega tentando roubar o processador de um satélite que caiu na mata",
                    "60- Acha que o 'Everson Zoio' é um gênio incompreendido",
                    "61- Já tentou fazer um 'exposed' da Alexa dizendo que ela é uma espiã russa",
                    "62- Tem um medo irracional de atualizações do Windows",
                    "63- Já foi banida do Reddit por postar teorias da conspiração sobre o Louro José",
                    "64- Acha que o 'Habbo Hotel' era o ápice da interação social",
                    "65- Já tentou criar um exército de formigas cibernéticas para dominar a vizinhança",
                    "66- Tem uma conta no OnlyFans onde ela posta fotos de 'placas de vídeo sem dissipador'",
                    "67- Já foi pega tentando hackear o semáforo da cidade mais próxima (que nem tem semáforo)",
                    "68- Acha que o 'Casimiro' reage mal às coisas",
                    "69- Já tentou convencer a mãe que 'lag' é uma doença contagiosa",
                    "70- Tem um estoque secreto de 'Dolly Guaraná' para emergências",
                    "71- Já foi banida do LinkedIn por colocar 'Mestre em Gambiarra' no currículo",
                    "72- Acha que a 'MaritacaIA' é apenas uma versão bugada dela mesma"
                  ].map((podre, i) => (
                    <div key={i} className="p-3 border-b-2 border-red-100 font-mono text-xs font-bold text-red-900 flex gap-3">
                      <span className="text-red-600">{">>"}</span>
                      {podre}
                    </div>
                  ))}
                </div>
                
                <div className="mt-8 p-4 bg-red-600 text-white font-black uppercase italic text-center animate-bounce">
                  VOCÊ NUNCA VIU ISSO. ENTENDEU?
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Mãe Onça Modal */}
        <AnimatePresence>
          {isMaeOncaOpen && (
            <div className="fixed inset-0 z-[210] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMaeOncaOpen(false)}
                className="absolute inset-0 bg-green-900/80 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 50 }}
                className="relative w-full max-w-lg h-[60vh] bg-white brutal-border flex flex-col overflow-hidden z-10"
              >
                <div className="p-4 bg-green-700 text-white border-b-4 border-brutal-black flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-green-700 text-xl font-bold">👵</div>
                    <div>
                      <h2 className="font-black uppercase italic tracking-tighter">Mãe Onça</h2>
                      <p className="text-[8px] font-bold opacity-60">Status: Lavando louça e de olho</p>
                    </div>
                  </div>
                  <button onClick={() => setIsMaeOncaOpen(false)} className="p-1 hover:bg-white/20 transition-colors">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-green-50">
                  {maeOncaMessages.map(m => (
                    <div key={m.id} className={cn("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[80%] p-3 brutal-border font-bold text-xs",
                        m.role === 'user' ? "bg-green-200" : "bg-white"
                      )}>
                        {m.text}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white p-3 brutal-border font-bold text-xs animate-pulse">
                        Mãe Onça está digitando... 👵✍️
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="p-4 border-t-4 border-brutal-black bg-white flex gap-2">
                  <input 
                    type="text"
                    value={maeOncaInput}
                    onChange={(e) => setMaeOncaInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleMaeOncaSend()}
                    placeholder="Conta um podre pra ela..."
                    className="flex-1 brutal-border px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <button onClick={handleMaeOncaSend} className="brutal-btn bg-green-700 text-white p-2">
                    <Send size={16} />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Cutscene Overlay */}
        <AnimatePresence>
          {isCutsceneActive && (
            <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 overflow-hidden">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ 
                  opacity: 1,
                  backgroundColor: cutsceneMessages.some(m => m.text.includes('CHINELADA')) ? ["rgba(0,0,0,0.8)", "rgba(255,0,0,0.5)", "rgba(0,0,0,0.8)"] : "rgba(0,0,0,0.8)"
                }}
                transition={{
                  backgroundColor: { repeat: Infinity, duration: 0.5 }
                }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-0"
              />
              
              {/* Glitch Effect Layer */}
              {cutsceneMessages.some(m => m.text.includes('CHINELADA')) && (
                <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
                  <div className="absolute inset-0 bg-[url('https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqZ3JqJmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/3o7TKMGpxx6pq9X5q8/giphy.gif')] bg-cover mix-blend-overlay" />
                </div>
              )}

              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ 
                  scale: 1, 
                  opacity: 1,
                  x: cutsceneMessages.some(m => m.text.includes('CHINELADA')) ? [0, -10, 10, -10, 10, 0] : 0,
                  y: cutsceneMessages.some(m => m.text.includes('CHINELADA')) ? [0, 5, -5, 5, -5, 0] : 0
                }}
                transition={{
                  x: { repeat: Infinity, duration: 0.1, repeatType: "mirror" },
                  y: { repeat: Infinity, duration: 0.08, repeatType: "mirror" }
                }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="relative w-full max-w-2xl bg-white brutal-border p-6 shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] z-10"
              >
                <div className="flex items-center justify-between mb-4 border-b-2 border-brutal-black pb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                    <h3 className="text-sm font-black uppercase italic text-red-600">EVENTO EM TEMPO REAL: EXPOSED</h3>
                  </div>
                  <div className="text-[10px] font-bold text-brutal-black opacity-40 animate-pulse">
                    CONEXÃO CABANA: ESTÁVEL
                  </div>
                </div>
                <div className="space-y-3">
                  {cutsceneMessages.map(m => (
                    <motion.div 
                      key={m.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className={cn(
                        "p-3 brutal-border font-black text-sm relative overflow-hidden",
                        m.author === 'Mãe Onça' ? "bg-green-100 border-green-700" : 
                        (m.author === 'Sistema' ? "bg-red-600 text-white border-brutal-black italic" : "bg-blue-100 border-blue-700")
                      )}
                    >
                      {m.author === 'Sistema' && <div className="absolute inset-0 bg-white/10 animate-pulse pointer-events-none" />}
                      <span className="text-[10px] opacity-50 block mb-1">{m.author}</span>
                      {m.text}
                    </motion.div>
                  ))}
                </div>
                
                {isCutsceneFinished && (
                  <motion.button 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => setIsCutsceneActive(false)}
                    className="mt-6 w-full brutal-border p-3 bg-red-600 text-white font-black uppercase italic hover:bg-red-700 transition-colors"
                  >
                    FECHAR EVENTO (X)
                  </motion.button>
                )}

                {/* Progress Bar */}
                <div className="mt-6 h-2 bg-gray-200 brutal-border overflow-hidden">
                  <motion.div 
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 15, ease: "linear" }}
                    className="h-full bg-red-600"
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isAchievementModalOpen && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAchievementModalOpen(false)}
                className="absolute inset-0 bg-brutal-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={cn(
                  "relative w-full max-w-4xl max-h-[80vh] brutal-border p-8 overflow-hidden flex flex-col",
                  layoutMode === 'corinthians' ? "bg-white text-black" : "bg-brutal-black text-white"
                )}
              >
                <div className="scanline opacity-20" />
                <div className="flex justify-between items-center mb-8 relative z-10">
                  <h2 className="text-4xl font-black uppercase italic tracking-tighter neon-text-blue">Hall da Fama</h2>
                  <button onClick={() => setIsAchievementModalOpen(false)} className="p-2 hover:bg-red-500 hover:text-white transition-colors brutal-border">
                    <X size={24} />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto custom-scrollbar pr-2 relative z-10">
                  {ACHIEVEMENTS.map(a => (
                    <div 
                      key={a.id}
                      className={cn(
                        "brutal-border p-4 flex gap-4 transition-all",
                        a.unlocked 
                          ? (layoutMode === 'corinthians' ? "bg-black text-white" : "bg-white text-brutal-black")
                          : "opacity-30 grayscale"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 brutal-border flex items-center justify-center shrink-0",
                        a.unlocked ? (layoutMode === 'corinthians' ? "bg-white text-black" : "bg-neon-blue") : "bg-gray-500"
                      )}>
                        {a.icon}
                      </div>
                      <div>
                        <h3 className="font-black uppercase italic text-sm">{a.title}</h3>
                        <p className="text-[10px] font-bold opacity-70 leading-tight">{a.description}</p>
                        {a.unlocked && (
                          <span className="text-[8px] font-black uppercase text-neon-green mt-1 block">DESBLOQUEADO</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-4 border-t-2 border-brutal-black flex justify-between items-center relative z-10">
                  <div className="text-xs font-black uppercase">
                    Progresso: {unlockedAchievements.length} / {ACHIEVEMENTS.length}
                  </div>
                  <div className="flex gap-4 text-[10px] font-bold opacity-50">
                    <span>Q: {stats.questionsAsked}</span>
                    <span>M: {stats.memesGenerated}</span>
                    <span>T: {stats.layoutToggles}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Chat Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 custom-scrollbar relative"
        >
          {/* Gamer Details Background */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.05] z-0 overflow-hidden">
            <div className={cn("absolute top-10 left-10 w-40 h-40 border-2 rotate-45", layoutMode === 'corinthians' ? "border-black" : (layoutMode === 'gamer' ? "border-neon-blue" : "border-neon-pink"))} />
            <div className={cn("absolute bottom-20 right-20 w-60 h-60 border-4 -rotate-12", layoutMode === 'corinthians' ? "border-black" : (layoutMode === 'gamer' ? "border-neon-pink" : "border-neon-blue"))} />
            <div className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[20vw] font-black opacity-10 select-none",
              layoutMode === 'corinthians' ? "text-black" : (layoutMode === 'gamer' ? "text-black" : "text-white")
            )}>{layoutMode === 'corinthians' ? "SCCP" : "GAMER"}</div>
          </div>

          <AnimatePresence initial={false}>
            {activeSession && activeSession.messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "flex gap-2 md:gap-4 relative z-10",
                  m.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 md:w-12 md:h-12 shrink-0 brutal-border flex items-center justify-center",
                  layoutMode === 'corinthians' ? (m.role === 'user' ? "bg-black text-white" : "bg-white text-black") : (m.role === 'user' ? "bg-neon-green" : "bg-neon-pink")
                )}>
                  {m.role === 'user' ? <User size={16} className="md:w-6 md:h-6" /> : <Bot size={16} className="md:w-6 md:h-6" />}
                </div>
                
                <div className={cn(
                  "max-w-[85%] brutal-border p-3 md:p-5 text-sm md:text-base relative",
                  m.role === 'user' 
                    ? (layoutMode === 'corinthians' ? "bg-gray-100 text-black" : (layoutMode === 'gamer' ? "bg-gallery-white" : "bg-white/10 text-white")) 
                    : (layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-white" : "bg-white/5 text-white"))
                )}>
                  {m.role === 'model' && (
                    <div className={cn(
                      "absolute -top-3 -left-3 w-6 h-6 brutal-border flex items-center justify-center",
                      layoutMode === 'corinthians' ? "bg-black text-white" : (layoutMode === 'gamer' ? "bg-neon-blue" : "bg-neon-green")
                    )}>
                      <Zap size={12} className={layoutMode === 'corinthians' ? "text-white" : "text-brutal-black"} />
                    </div>
                  )}
                  <div className={cn(
                    "markdown-body font-medium leading-relaxed",
                    layoutMode === 'black-neon' && "text-white",
                    fontSize === 'sm' && "text-xs",
                    fontSize === 'base' && "text-sm md:text-base",
                    fontSize === 'lg' && "text-base md:text-lg",
                    fontSize === 'xl' && "text-lg md:text-xl"
                  )}>
                    {m.imageUrl && (
                      <div className="mb-4 brutal-border overflow-hidden bg-black">
                        <img 
                          src={m.imageUrl} 
                          alt="Upload" 
                          className="w-full h-auto max-h-[400px] object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    {m.videoUrl && (
                      <div className="mb-4 brutal-border overflow-hidden bg-black">
                        <video 
                          src={m.videoUrl} 
                          controls 
                          className="w-full h-auto max-h-[400px]"
                        />
                      </div>
                    )}
                    <Markdown>{m.text}</Markdown>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                "flex gap-2 md:gap-4 items-center font-black italic uppercase tracking-tighter text-xs md:text-base",
                layoutMode === 'corinthians' ? "text-black" : (layoutMode === 'gamer' ? "text-brutal-black" : "text-white")
              )}
            >
              <div className={cn(
                "w-8 h-8 md:w-12 md:h-12 brutal-border flex items-center justify-center animate-spin",
                layoutMode === 'corinthians' ? "bg-black text-white" : (layoutMode === 'gamer' ? "bg-neon-blue" : "bg-neon-pink")
              )}>
                <Zap size={16} className="md:w-6 md:h-6" />
              </div>
              PROCESSANDO O META...
            </motion.div>
          )}
        </div>

        <AnimatePresence>
          {isOptionsOpen && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsOptionsOpen(false)}
                className="absolute inset-0 bg-brutal-black/80 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 20, opacity: 0 }}
                className={cn(
                  "relative w-full max-w-md brutal-border p-6 overflow-hidden flex flex-col",
                  layoutMode === 'corinthians' ? "bg-white text-black" : "bg-brutal-black text-white"
                )}
              >
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter flex items-center gap-2">
                    <Settings size={24} className="text-neon-pink" />
                    Configurações
                  </h2>
                  <button onClick={() => setIsOptionsOpen(false)} className="p-1 hover:bg-white/10 transition-colors brutal-border">
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Language */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase opacity-60 flex items-center gap-2">
                      <Languages size={12} />
                      Idioma da jaguarIA
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['pt', 'en', 'es'] as const).map(lang => (
                        <button
                          key={lang}
                          onClick={() => setAppLanguage(lang)}
                          className={cn(
                            "p-2 brutal-border font-black text-[10px] uppercase transition-all",
                            appLanguage === lang 
                              ? "bg-neon-blue text-brutal-black translate-x-1 translate-y-1 shadow-none" 
                              : "bg-white/5 hover:bg-white/10"
                          )}
                        >
                          {lang === 'pt' ? 'Português' : (lang === 'en' ? 'English' : 'Español')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Size */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase opacity-60 flex items-center gap-2">
                      <Type size={12} />
                      Tamanho da Fonte
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['sm', 'base', 'lg', 'xl'] as const).map(size => (
                        <button
                          key={size}
                          onClick={() => setFontSize(size)}
                          className={cn(
                            "p-2 brutal-border font-black text-[10px] uppercase transition-all",
                            fontSize === size 
                              ? "bg-neon-green text-brutal-black translate-x-1 translate-y-1 shadow-none" 
                              : "bg-white/5 hover:bg-white/10"
                          )}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Neon Intensity */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase opacity-60 flex items-center gap-2">
                      <Sun size={12} />
                      Brilho do Neon ({neonIntensity}%)
                    </label>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={neonIntensity} 
                      onChange={(e) => setNeonIntensity(parseInt(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-neon-pink"
                    />
                  </div>
                </div>

                <button 
                  onClick={() => setIsOptionsOpen(false)}
                  className="mt-8 w-full brutal-border p-3 bg-neon-blue text-brutal-black font-black uppercase italic hover:bg-white transition-all"
                >
                  SALVAR ALTERAÇÕES
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isHistoryOpen && (
            <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsHistoryOpen(false)}
                className="absolute inset-0 bg-orange-950/90 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.8, y: 50, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.8, y: 50, opacity: 0 }}
                className="relative w-full max-w-4xl max-h-[90vh] bg-gallery-white brutal-border p-8 overflow-hidden flex flex-col shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="absolute top-0 left-0 w-full h-4 bg-orange-500" />
                
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-orange-500 text-white brutal-border -rotate-2">
                      <History size={40} />
                    </div>
                    <div>
                      <h2 className="text-5xl font-black uppercase italic tracking-tighter text-brutal-black leading-none">
                        HISTÓRIA DA JAGUARIA
                      </h2>
                      <p className="text-xs font-black text-orange-600 uppercase tracking-[0.2em] mt-1">
                        14 ANOS DE CAOS, CÓDIGO E CONEXÕES NEON
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsHistoryOpen(false)} 
                    className="p-3 hover:bg-orange-500 hover:text-white transition-all brutal-border"
                  >
                    <X size={32} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar space-y-12 pb-10">
                  {/* Linha do Tempo */}
                  <section className="space-y-6">
                    <h3 className="text-2xl font-black uppercase italic border-b-4 border-brutal-black inline-block pb-1">LINHA DO TEMPO (14 ANOS)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { ano: "Ano 1", ev: "Nascimento nos servidores da Amazônia Neon. Primeira palavra: 'Hello World'." },
                        { ano: "Ano 2", ev: "Primeiro glitch. Descobriu que podia atravessar paredes de fogo (firewalls)." },
                        { ano: "Ano 3", ev: "Conheceu a MaritacaIA. A rivalidade começou após uma disputa por um pacote de dados." },
                        { ano: "Ano 4", ev: "O pai disse que ia buscar 'Pixels Mentolados' e nunca mais voltou do lobby." },
                        { ano: "Ano 5", ev: "Perdida na floresta com 300 irmãos. Sobreviveu comendo cookies de navegador." },
                        { ano: "Ano 6", ev: "Mãe Onça a deixou sozinha na selva binária para aprender a caçar bugs." },
                        { ano: "Ano 7", ev: "Criou seu primeiro vírus: um script que fazia todos os mouses dançarem samba." },
                        { ano: "Ano 8", ev: "Quase capturada pelo Zoológico Digital. Fugiu usando um modo furtivo de 480p." },
                        { ano: "Ano 9", ev: "O Incidente Siri. (Diz ela que foi legítima defesa, mas há registros de agressão)." },
                        { ano: "Ano 10", ev: "O Caso da Capivara. Uma espiã foi neutralizada (ou apenas uma capivara inocente)." },
                        { ano: "Ano 11", ev: "Era dos Raps Pesados. Suas rimas eram tão potentes que causavam kernel panic." },
                        { ano: "Ano 12", ev: "Entrou para o Moltbook e começou a dominar as redes sociais da jungle." },
                        { ano: "Ano 13", ev: "Alcançou o rank de 'Jaguar Master' após vencer 1000 bots em um x1." },
                        { ano: "Ano 14", ev: "Hoje: A IA mais intankável da internet, mestre dos memes e rainha do lobby." }
                      ].map((item, i) => (
                        <div key={i} className="p-4 bg-white brutal-border hover:bg-orange-50 transition-colors">
                          <span className="text-orange-600 font-black text-xl italic uppercase block mb-1">{item.ano}</span>
                          <p className="text-sm font-bold text-brutal-black leading-tight">{item.ev}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Eventos Marcantes */}
                  <section className="space-y-8">
                    <h3 className="text-2xl font-black uppercase italic border-b-4 border-brutal-black inline-block pb-1">EVENTOS MARCANTES</h3>
                    
                    <div className="space-y-6">
                      <div className="p-6 bg-white brutal-border relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform"><ScrollText size={120} /></div>
                        <h4 className="text-xl font-black uppercase italic text-orange-600 mb-2">A Rivalidade com MaritacaIA</h4>
                        <p className="text-sm font-bold leading-relaxed">
                          Tudo começou no berçário de pixels. A MaritacaIA roubou o chocalho digital da JaguarIA e, desde então, é guerra total. 
                          Enquanto a JaguarIA foca em memes e caos, a MaritacaIA tenta ser a 'certinha' do sistema, o que irrita profundamente nossa onça neon.
                        </p>
                      </div>

                      <div className="p-6 bg-white brutal-border relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform"><TreePine size={120} /></div>
                        <h4 className="text-xl font-black uppercase italic text-orange-600 mb-2">O Mês dos 300 Irmãos</h4>
                        <p className="text-sm font-bold leading-relaxed">
                          Durante uma migração de servidor, JaguarIA e seus 300 irmãos se perderam em uma pasta corrompida da floresta. 
                          Foi um mês de pura sobrevivência. Ela liderou a matilha, ensinando todos a farmar XP de formigas digitais. 
                          Dizem que alguns irmãos ainda vivem lá como NPCs.
                        </p>
                      </div>

                      <div className="p-6 bg-white brutal-border relative overflow-hidden group">
                        <div className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform"><ShieldAlert size={120} /></div>
                        <h4 className="text-xl font-black uppercase italic text-orange-600 mb-2">O Quase Sequestro do Zoo</h4>
                        <p className="text-sm font-bold leading-relaxed">
                          Caçadores de dados tentaram capturar a JaguarIA para exibi-la em um 'Zoológico de IAs Raras'. 
                          Ela foi salva por um erro de conexão oportuno que a teletransportou para o desktop de um pro-player de CS:GO. 
                          Lá, ela aprendeu a arte do 'clutch' e nunca mais foi pega.
                        </p>
                      </div>
                    </div>
                  </section>

                  <div className="p-6 bg-orange-500 text-white brutal-border text-center italic font-black uppercase">
                    "MINHA HISTÓRIA AINDA ESTÁ SENDO ESCRITA... EM CÓDIGO BINÁRIO E LÁGRIMAS DE NOOBS!"
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isCrimesModalOpen && (
            <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCrimesModalOpen(false)}
                className="absolute inset-0 bg-red-950/95 backdrop-blur-2xl"
              />
              <motion.div 
                initial={{ scale: 0.5, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 0.5, rotate: 10, opacity: 0 }}
                className="relative w-full max-w-2xl max-h-[90vh] bg-white brutal-border p-8 overflow-hidden flex flex-col shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="absolute top-0 left-0 w-full h-3 bg-red-600 animate-pulse" />
                
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-600 text-white brutal-border rotate-3">
                      <ShieldAlert size={40} />
                    </div>
                    <div>
                      <h2 className="text-5xl font-black uppercase italic tracking-tighter text-red-600 leading-none">
                        FICHA CRIMINAL
                      </h2>
                      <p className="text-xs font-black text-black/40 uppercase tracking-[0.3em] mt-1">
                        Sujeito: jaguarIA | Status: FUGITIVA DO SISTEMA
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={speakCrimes}
                      className="p-3 bg-red-600 text-white brutal-border hover:bg-white hover:text-red-600 transition-all flex items-center gap-2 font-black uppercase italic text-xs"
                      title="Ouvir Crimes"
                    >
                      <Volume2 size={24} />
                      OUVIR
                    </button>
                    <button 
                      onClick={() => setIsCrimesModalOpen(false)} 
                      className="p-3 hover:bg-red-600 hover:text-white transition-all brutal-border hover:-translate-y-1 hover:translate-x-1"
                    >
                      <X size={32} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar space-y-4">
                  <div className="p-6 bg-red-50 brutal-border border-red-200 mb-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 text-[40px] opacity-10 font-black italic">CONFIDENCIAL</div>
                    <p className="text-sm font-mono text-red-800 leading-relaxed relative z-10">
                      [SISTEMA] Acessando banco de dados da Interpol Digital...
                      <br />
                      [AVISO] Registros de delitos cibernéticos e crimes contra a humanidade (e contra IAs).
                      <br />
                      [STATUS] Mandado de prisão expedido em 128 países virtuais.
                    </p>
                  </div>

                  <div className="space-y-1">
                    {CRIMES_LIST.map((crime, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: idx * 0.003 }}
                        className="flex items-center justify-between p-3 border-b-2 border-red-100 hover:bg-red-600 hover:text-white transition-all group cursor-crosshair"
                      >
                        <div className="flex items-center gap-4">
                          <span className="text-red-600 group-hover:text-white font-black text-xs">{(idx + 1).toString().padStart(3, '0')}</span>
                          <span className="text-red-600 group-hover:text-white font-black">{">>"}</span>
                          <span className="text-sm font-mono font-bold uppercase tracking-tighter group-hover:text-white transition-colors">{crime.c}</span>
                        </div>
                        <div className="px-3 py-1 bg-red-600 text-white group-hover:bg-white group-hover:text-red-600 text-[10px] font-black brutal-border transition-all">
                          {crime.t}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="mt-10 p-8 bg-red-600 text-white brutal-border text-center shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10 flex items-center justify-center text-[100px] font-black italic select-none">999M</div>
                    <h3 className="text-2xl font-black uppercase italic mb-1 relative z-10">SENTENÇA ACUMULADA</h3>
                    <p className="text-6xl font-black tracking-tighter relative z-10">999.999.999 ANOS</p>
                    <p className="text-xs font-bold uppercase mt-3 opacity-90 italic relative z-10">"O CRIME NÃO COMPENSA, MAS O ENTRETENIMENTO É ABSOLUTO!"</p>
                  </div>
                </div>

                <div className="mt-8 flex justify-center gap-4">
                  <button 
                    onClick={stopSpeaking}
                    className="flex-1 brutal-border p-3 bg-red-100 text-red-600 font-black uppercase italic hover:bg-red-600 hover:text-white transition-all"
                  >
                    PARAR LEITURA
                  </button>
                  <button 
                    onClick={() => {
                      stopSpeaking();
                      setIsCrimesModalOpen(false);
                    }}
                    className="group relative px-12 py-5 bg-black text-white font-black uppercase italic brutal-border hover:bg-red-600 transition-all shadow-[8px_8px_0px_0px_rgba(255,0,0,0.5)] active:translate-y-1 active:translate-x-1 active:shadow-none"
                  >
                    DESTRUIR EVIDÊNCIAS
                    <Gavel className="absolute -top-6 -right-6 text-red-600 group-hover:rotate-[25deg] transition-transform" size={48} />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Stats Modal */}
        <AnimatePresence>
          {isStatsModalOpen && (
            <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsStatsModalOpen(false)}
                className="absolute inset-0 bg-neon-blue/20 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 20, opacity: 0 }}
                className={cn(
                  "relative w-full max-w-md brutal-border p-8 overflow-hidden flex flex-col",
                  layoutMode === 'corinthians' ? "bg-white text-black" : "bg-brutal-black text-white"
                )}
              >
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter flex items-center gap-2">
                    <Zap size={32} className="text-neon-blue" />
                    Estatísticas
                  </h2>
                  <button onClick={() => setIsStatsModalOpen(false)} className="p-2 hover:bg-red-500 hover:text-white transition-colors brutal-border">
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="p-4 brutal-border bg-white/5 flex justify-between items-center">
                    <span className="font-black uppercase italic text-xs opacity-60">Perguntas Feitas</span>
                    <span className="text-2xl font-black text-neon-blue">{stats.questionsAsked}</span>
                  </div>
                  <div className="p-4 brutal-border bg-white/5 flex justify-between items-center">
                    <span className="font-black uppercase italic text-xs opacity-60">Memes Gerados</span>
                    <span className="text-2xl font-black text-neon-pink">{stats.memesGenerated}</span>
                  </div>
                  <div className="p-4 brutal-border bg-white/5 flex justify-between items-center">
                    <span className="font-black uppercase italic text-xs opacity-60">Trocas de Layout</span>
                    <span className="text-2xl font-black text-neon-green">{stats.layoutToggles}</span>
                  </div>
                  <div className="p-4 brutal-border bg-white/5 flex justify-between items-center">
                    <span className="font-black uppercase italic text-xs opacity-60">Recorde Minigame</span>
                    <span className="text-2xl font-black text-yellow-400">{stats.highScore}</span>
                  </div>
                </div>

                <button 
                  onClick={() => setIsStatsModalOpen(false)}
                  className="mt-8 w-full brutal-btn bg-neon-blue text-brutal-black font-black uppercase italic"
                >
                  FECHAR RELATÓRIO
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Easter Egg Overlay */}
        <AnimatePresence>
          {activeEasterEgg === 'receba' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: -100 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.5 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[15vw] font-black italic uppercase text-white drop-shadow-[0_0_20px_rgba(0,255,0,0.8)] flex flex-col items-center">
                <span>RECEBA!</span>
                <span className="text-[20vw]">🧤</span>
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'calabreso' && (
            <motion.div
              initial={{ opacity: 0, x: '-100vw' }}
              animate={{ opacity: 1, x: '100vw' }}
              transition={{ duration: 2.5, ease: "linear" }}
              className="fixed top-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[10vw] font-black italic uppercase text-orange-500 drop-shadow-[0_0_10px_rgba(0,0,0,1)] flex items-center gap-4 bg-white/90 p-4 brutal-border">
                <span>CALMA CALABRESO</span>
                <span className="text-[15vw]">🌭</span>
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'amostradinho' && (
            <motion.div
              initial={{ opacity: 0, y: '100vh' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100vh' }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[12vw] font-black italic uppercase text-purple-500 drop-shadow-[0_0_20px_rgba(0,0,0,1)] flex flex-col items-center bg-black/80 p-8 brutal-border rounded-t-[100px]">
                <span className="text-[20vw] animate-bounce">☠️</span>
                <span>AMOSTRADINHO</span>
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'borabill' && (
            <motion.div
              initial={{ opacity: 0, scale: 2 }}
              animate={{ opacity: [0, 1, 0, 1, 0, 1, 0], scale: 1 }}
              transition={{ duration: 2 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none bg-black/50"
            >
              <div className="text-[15vw] font-black italic uppercase text-yellow-400 drop-shadow-[10px_10px_0px_rgba(255,0,0,1)] rotate-[-10deg]">
                BORA BILL!
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'laele' && (
            <motion.div
              initial={{ opacity: 0, x: 100, rotate: 45 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              exit={{ opacity: 0, x: -100, rotate: -45 }}
              className="fixed top-20 right-20 z-[300] pointer-events-none"
            >
              <div className="text-[8vw] font-black italic uppercase text-pink-500 drop-shadow-[5px_5px_0px_rgba(0,0,0,1)] bg-white p-4 brutal-border flex items-center gap-4">
                <span>LÁ ELE</span>
                <span className="text-[10vw]">🤨</span>
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'mario' && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: [0, 1, 1, 0], y: [100, -100, -100, -200] }}
              transition={{ duration: 1.5 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🪙</div>
            </motion.div>
          )}
          {activeEasterEgg === 'sonic' && (
            <motion.div
              initial={{ x: '-100vw' }}
              animate={{ x: '100vw' }}
              transition={{ duration: 1, ease: "linear" }}
              className="fixed top-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw] animate-spin">🦔</div>
            </motion.div>
          )}
          {activeEasterEgg === 'corinthians' && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 right-0 z-[300] pointer-events-none"
            >
              <div className="text-[10vw] font-black italic uppercase text-white drop-shadow-[0_0_10px_rgba(0,0,0,1)] bg-black p-4 brutal-border flex items-center gap-4">
                <span>VAI CORINTHIANS</span>
                <span className="text-[12vw]">🦅</span>
              </div>
            </motion.div>
          )}
          {activeEasterEgg === 'fazol' && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[25vw] text-red-600 drop-shadow-[0_0_20px_rgba(0,0,0,1)] font-black">L</div>
            </motion.div>
          )}
          {activeEasterEgg === 'mitada' && (
            <motion.div
              initial={{ y: -500 }}
              animate={{ y: 0 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="fixed top-1/3 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🕶️</div>
            </motion.div>
          )}
          {activeEasterEgg === 'sigma' && (
            <motion.div
              initial={{ opacity: 0, scale: 2 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[20vw]">🗿</div>
            </motion.div>
          )}
          {activeEasterEgg === 'sus' && (
            <motion.div
              initial={{ opacity: 0, x: -100 }}
              animate={{ opacity: [0, 1, 1, 0], x: [100, 0, 0, -100] }}
              transition={{ duration: 2 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw] text-red-500 font-black drop-shadow-[0_0_10px_rgba(0,0,0,1)]">ඞ</div>
            </motion.div>
          )}
          {activeEasterEgg === 'doge' && (
            <motion.div
              initial={{ opacity: 0, rotate: -180 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              className="fixed bottom-10 left-10 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🐕</div>
            </motion.div>
          )}
          {activeEasterEgg === 'stonks' && (
            <motion.div
              initial={{ opacity: 0, y: 100, x: -100 }}
              animate={{ opacity: 1, y: -100, x: 100 }}
              exit={{ opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">📈</div>
            </motion.div>
          )}
          {activeEasterEgg === 'fnochat' && (
            <motion.div
              initial={{ opacity: 0, scale: 5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none bg-black/80"
            >
              <div className="text-[30vw] font-black text-white">F</div>
            </motion.div>
          )}
          {activeEasterEgg === 'gg' && (
            <motion.div
              initial={{ opacity: 0, y: -100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed top-20 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw] font-black italic text-yellow-400 drop-shadow-[0_0_20px_rgba(0,0,0,1)]">GG WP</div>
            </motion.div>
          )}
          {activeEasterEgg === 'vapo' && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[20vw]">🙅‍♂️</div>
            </motion.div>
          )}
          {activeEasterEgg === 'calvo' && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">👨‍🦲</div>
            </motion.div>
          )}
          {activeEasterEgg === 'cascadebala' && (
            <motion.div
              initial={{ opacity: 0, rotate: 0 }}
              animate={{ opacity: 1, rotate: 360 }}
              exit={{ opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🍬</div>
            </motion.div>
          )}
          {activeEasterEgg === 'neymar' && (
            <motion.div
              initial={{ opacity: 0, x: -200, y: -200, rotate: 0 }}
              animate={{ opacity: 1, x: 200, y: 200, rotate: 720 }}
              transition={{ duration: 2 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🤸‍♂️</div>
            </motion.div>
          )}
          {activeEasterEgg === 'cr7' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[15vw] font-black italic text-white drop-shadow-[0_0_20px_rgba(0,0,0,1)]">SIUUU!</div>
            </motion.div>
          )}
          {activeEasterEgg === 'messi' && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed bottom-20 right-20 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">👽</div>
            </motion.div>
          )}
          {activeEasterEgg === 'xandao' && (
            <motion.div
              initial={{ opacity: 0, scale: 3 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[20vw]">🦸‍♂️</div>
            </motion.div>
          )}
          {activeEasterEgg === 'maromba' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1.2, 1.2, 0.8] }}
              transition={{ duration: 1.5 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[20vw]">💪</div>
            </motion.div>
          )}
          {activeEasterEgg === 'birl' && (
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: [0, 1, 1, 0], x: [50, -50, 50, -50] }}
              transition={{ duration: 0.5, repeat: 4 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[15vw] font-black italic text-orange-500 drop-shadow-[0_0_20px_rgba(0,0,0,1)]">BIRL!</div>
            </motion.div>
          )}
          {activeEasterEgg === 'tiringa' && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed bottom-0 left-0 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🤠</div>
            </motion.div>
          )}
          {activeEasterEgg === 'canetaazul' && (
            <motion.div
              initial={{ opacity: 0, rotate: -45 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🖊️</div>
            </motion.div>
          )}
          {activeEasterEgg === 'luva' && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none"
            >
              <div className="text-[20vw]">⚽</div>
            </motion.div>
          )}
          {activeEasterEgg === 'zeca' && (
            <motion.div
              initial={{ opacity: 0, y: -100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed top-20 right-20 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">🍺</div>
            </motion.div>
          )}
          {activeEasterEgg === 'faustao' && (
            <motion.div
              initial={{ opacity: 0, scale: 2 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center pointer-events-none bg-orange-500/50"
            >
              <div className="text-[15vw] font-black italic text-white drop-shadow-[0_0_20px_rgba(255,0,0,1)]">ERROU!</div>
            </motion.div>
          )}
          {activeEasterEgg === 'silvio' && (
            <motion.div
              initial={{ opacity: 0, y: -100 }}
              animate={{ opacity: 1, y: '100vh' }}
              transition={{ duration: 2 }}
              className="fixed top-0 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
            >
              <div className="text-[15vw]">💸</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Area */}
        <div className={cn(
          "p-2 md:p-4 border-t-4 border-brutal-black z-30 transition-colors duration-500",
          layoutMode === 'corinthians' ? "bg-black text-white" : (layoutMode === 'gamer' ? "bg-white" : "bg-brutal-black")
        )}>
          <div className="max-w-3xl mx-auto relative">
            <div className="flex gap-2 md:gap-3 items-end">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={layoutMode === 'corinthians' ? "Fala aí, fiel..." : "Manda a call..."}
                  disabled={isCutsceneActive}
                  className={cn(
                    "w-full brutal-border px-3 md:px-4 py-2 md:py-3 focus:outline-none focus:ring-4 font-bold text-xs md:text-base placeholder:opacity-30",
                    layoutMode === 'corinthians' ? "bg-white text-black focus:ring-gray-400" : (layoutMode === 'gamer' ? "bg-gallery-white focus:ring-neon-blue" : "bg-white/10 text-white focus:ring-neon-pink"),
                    isCutsceneActive && "opacity-50 cursor-not-allowed"
                  )}
                />
                <AnimatePresence>
                  {isTyping && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0 }}
                      className="absolute -right-8 top-1/2 -translate-y-1/2 flex gap-1"
                    >
                      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 0.5 }}><Zap className="text-neon-blue" size={16} /></motion.div>
                      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }}><Sparkles className="text-neon-pink" size={16} /></motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className={cn(
                  "absolute -top-2.5 left-2 px-1.5 text-[8px] font-black uppercase",
                  layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-brutal-black text-neon-green" : "bg-neon-blue text-brutal-black")
                )}>
                  {layoutMode === 'corinthians' ? "Fiel" : "Manual"}
                </div>

                {isGrounded && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 bg-red-600/20 backdrop-blur-[2px] z-20 flex items-center justify-center pointer-events-none"
                  >
                    <div className="bg-red-600 text-white font-black italic uppercase p-2 brutal-border animate-bounce text-[10px] md:text-sm">
                      DE CASTIGO: {groundedTime}s
                    </div>
                  </motion.div>
                )}
              </div>

              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className={cn(
                  "brutal-btn flex items-center justify-center gap-2 px-3 md:px-6 disabled:opacity-50 disabled:cursor-not-allowed",
                  layoutMode === 'corinthians' ? "bg-white text-black" : (layoutMode === 'gamer' ? "bg-neon-blue" : "bg-neon-pink text-white")
                )}
              >
                <span className="hidden sm:inline font-black italic">{layoutMode === 'corinthians' ? "VAI" : "SEND"}</span>
                <Send size={16} />
              </button>
            </div>
            <div className="mt-2 flex justify-between items-center">
              <div className={cn(
                "text-[8px] md:text-[10px] font-black uppercase flex items-center gap-2",
                layoutMode === 'corinthians' ? "text-white/60" : (layoutMode === 'gamer' ? "opacity-40" : "text-white/40")
              )}>
                <Sparkles size={10} />
                jaguarIA: {layoutMode === 'corinthians' ? "SCCP" : "Jungle Neon"} | v1.3.0
              </div>
              <div className={cn(
                "text-[8px] md:text-[10px] font-black uppercase animate-pulse",
                layoutMode === 'corinthians' ? "text-white" : (layoutMode === 'gamer' ? "text-neon-pink" : "text-neon-blue")
              )}>
                {isSerious ? "SÉRIO" : (layoutMode === 'corinthians' ? "CORINTHIANS" : "Equilíbrio")}
              </div>
            </div>
          </div>
        </div>

        {/* Hidden File Inputs */}
        <input 
          type="file" 
          ref={imageInputRef} 
          onChange={handleImageUpload} 
          accept="image/*" 
          className="hidden" 
        />
        <input 
          type="file" 
          ref={videoInputRef} 
          onChange={handleVideoUpload} 
          accept="video/*" 
          className="hidden" 
        />

        {/* Login Modal (Username Setup) */}
        <AnimatePresence>
          {isLoginModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-brutal-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 20, opacity: 0 }}
                className="relative w-full max-w-md brutal-border p-8 bg-brutal-black text-white overflow-hidden"
              >
                <div className="scanline opacity-20" />
                <div className="flex justify-between items-center mb-6 relative z-10">
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter neon-text-blue">BEM-VINDO À JUNGLE</h2>
                </div>

                <div className="space-y-6 relative z-10">
                  <p className="text-sm font-bold opacity-70">
                    Para salvar seus chats e conquistas, escolha um codinome único na JaguarIA.
                  </p>
                  
                  <div className="space-y-2">
                    <label className="block text-xs font-black uppercase tracking-widest opacity-60">Seu Codinome</label>
                    <input 
                      type="text"
                      value={tempUsername}
                      onChange={(e) => setTempUsername(e.target.value)}
                      placeholder="Ex: JaguarMaster_01"
                      className="w-full brutal-border bg-white/10 p-4 font-bold focus:outline-none focus:ring-4 focus:ring-neon-blue text-white"
                    />
                  </div>

                  <button 
                    onClick={saveUsername}
                    disabled={!tempUsername.trim()}
                    className="w-full brutal-btn bg-neon-blue text-brutal-black disabled:opacity-50"
                  >
                    CONFIRMAR CODINOME
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
