const { useState, useEffect, useRef, useLayoutEffect, useMemo } = React;

    /* ---------- 純工具函式（元件外，引用穩定） ---------- */
    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = String(timeStr).split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };

    const minutesToTime = (mins) => {
      const h = Math.floor(mins / 60) % 24;
      const m = mins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    const getDaysDiff = (laterDateStr, earlierDateStr) => {
      if (!laterDateStr || !earlierDateStr) return null;
      const [y1, m1, d1] = laterDateStr.split('-').map(Number);
      const [y2, m2, d2] = earlierDateStr.split('-').map(Number);
      const dt1 = new Date(y1, m1 - 1, d1);
      const dt2 = new Date(y2, m2 - 1, d2);
      return Math.round((dt1 - dt2) / (1000 * 60 * 60 * 24));
    };

    const calculateTotalFee = (item, customStudentCount = null) => {
      const coach = Number(item.coachFee) || 0;
      const court = Number(item.courtFee) || 0;
      const studentsList = item.enrolledStudents || [];
      const count = customStudentCount !== null ? customStudentCount : studentsList.length;
      if (item.feeMode === 'per_person') {
        return (coach * count) + court;
      }
      return coach + court;
    };

    const getLessonReceivedIncome = (item) => {
      const studentsList = item.enrolledStudents || [];
      if (studentsList.length === 0) return 0;
      const coach = Number(item.coachFee) || 0;
      const court = Number(item.courtFee) || 0;
      const totalCount = studentsList.length;

      if (item.feeMode === 'per_person') {
        return studentsList.reduce((acc, st) => {
          return acc + (st.isPaid ? (coach + (court / totalCount)) : 0);
        }, 0);
      }
      const paidCount = studentsList.filter(st => st.isPaid).length;
      return (paidCount / totalCount) * (coach + court);
    };

    /* ---------- localStorage 安全存取 ---------- */
    const loadLS = (key, fallback) => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        console.warn('localStorage 讀取失敗:', key, e);
        return fallback;
      }
    };

    const saveLS = (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.warn('localStorage 寫入失敗:', key, e);
      }
    };

    /* ---------- Error Boundary ---------- */
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
      }
      static getDerivedStateFromError(error) {
        return { hasError: true, error };
      }
      componentDidCatch(error, info) {
        console.error('App Error:', error, info);
      }
      handleReload = () => {
        this.setState({ hasError: false, error: null });
        window.location.reload();
      };
      handleExportRaw = () => {
        try {
          const data = {
            courtPayers: localStorage.getItem('th_badminton_courtPayers'),
            courseTypes: localStorage.getItem('th_badminton_courseTypes'),
            students: localStorage.getItem('th_badminton_students'),
            schedule: localStorage.getItem('th_badminton_schedule'),
          };
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `th_badminton_raw_backup_${Date.now()}.json`;
          a.click();
        } catch (e) {
          alert('匯出失敗：' + e.message);
        }
      };
      render() {
        if (this.state.hasError) {
          return (
            <div style={{ maxWidth: '420px', margin: '80px auto', padding: '24px', fontFamily: '-apple-system, sans-serif', color: '#1d1d1f' }}>
              <h2 style={{ marginTop: 0 }}>😵 應用程式發生錯誤</h2>
              <p style={{ color: '#86868b', fontSize: '14px', wordBreak: 'break-word' }}>
                {String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error)}
              </p>
              <p style={{ fontSize: '14px', color: '#86868b' }}>
                你的資料仍然存在瀏覽器的 localStorage 中。建議先匯出原始備份，再重新載入。
              </p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button onClick={this.handleExportRaw} style={{ flex: 1, padding: '12px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}>匯出原始備份</button>
                <button onClick={this.handleReload} style={{ flex: 1, padding: '12px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}>重新載入</button>
              </div>
            </div>
          );
        }
        return this.props.children;
      }
    }

    /* ---------- iOS 原生風格開關 (Toggle) ---------- */
    const IOSToggle = ({ checked, onChange, isDarkMode, activeColor = '#34c759' }) => (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        style={{
          position: 'relative',
          width: '48px',
          height: '28px',
          borderRadius: '999px',
          border: 'none',
          padding: 0,
          flexShrink: 0,
          cursor: 'pointer',
          backgroundColor: checked ? activeColor : (isDarkMode ? '#39393d' : '#d1d1d6'),
          transition: 'background-color 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
          WebkitTapHighlightColor: 'transparent',
          outline: 'none'
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '2px',
            left: '2px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.22), 0 0 1px rgba(0, 0, 0, 0.08)',
            transform: checked ? 'translateX(20px)' : 'translateX(0px)',
            transition: 'transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
            pointerEvents: 'none'
          }}
        />
      </button>
    );

    function BadmintonCoachApp() {
      const APP_VERSION = "v5.3.0";
      const LAST_UPDATED = "2026-12-30";

      const getRealTodayString = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const getMonthString = (dateStr) => (dateStr || '').substring(0, 7);

      const [isDarkMode, setIsDarkMode] = useState(() => {
        try {
          const saved = localStorage.getItem('th_badminton_darkMode');
          if (saved !== null) return JSON.parse(saved);
        } catch (e) { /* ignore */ }
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      });

      useEffect(() => {
        saveLS('th_badminton_darkMode', isDarkMode);
        document.body.style.backgroundColor = isDarkMode ? '#121212' : '#f5f5f7';
      }, [isDarkMode]);

      const theme = {
        bg: isDarkMode ? '#121212' : '#f5f5f7',
        cardBg: isDarkMode ? '#1e1e1e' : '#ffffff',
        textPrimary: isDarkMode ? '#e0e0e0' : '#1d1d1f',
        textSecondary: isDarkMode ? '#b0b0b5' : '#6e6e73',
        textMuted: isDarkMode ? '#98989f' : '#86868b',
        border: isDarkMode ? '#2c2c2c' : '#e5e5ea',
        inputBg: isDarkMode ? '#2d2d2d' : '#f2f2f7',
        inputText: isDarkMode ? '#e0e0e0' : '#1d1d1f',
        inputBorder: isDarkMode ? '#444444' : '#d1d1d6',
        modalBg: isDarkMode ? '#1e1e1e' : '#ffffff',
        tableHeader: isDarkMode ? '#252525' : '#f2f2f7',
        shadow: isDarkMode ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0, 0, 0, 0.06)',
        accent: '#0071e3',
        accentHover: '#0077ed'
      };

      const [todayStr, setTodayStr] = useState(getRealTodayString());
      const [selectedDate, setSelectedDate] = useState(todayStr);

      const [scheduleMonth, setScheduleMonth] = useState(getMonthString(todayStr));
      const [revenueMonth, setRevenueMonth] = useState(getMonthString(todayStr));

      const [calendarViewMode, setCalendarViewMode] = useState('month');
      
      const [showScheduleAmount, setShowScheduleAmount] = useState(false);
      
      const [showAmount, setShowAmount] = useState(false);
      const [activeTab, setActiveTab] = useState('schedule');
      const [expandedPayers, setExpandedPayers] = useState({});

      const [revenueViewMode, setRevenueViewMode] = useState('month');
      const [selectedYear, setSelectedYear] = useState(() => todayStr.substring(0, 4));
      const [revenueStatusFilter, setRevenueStatusFilter] = useState('all');

      const [activeStudentDetail, setActiveStudentDetail] = useState(null);
      const [isEditingDetail, setIsEditingDetail] = useState(false);
      const [studentSort, setStudentSort] = useState('name');
      const [studentStatusFilter, setStudentStatusFilter] = useState('all');

      const [monthSlideDir, setMonthSlideDir] = useState('');
      const touchStartXRef = useRef(0);
      const touchStartYRef = useRef(0);

      const [scrolled, setScrolled] = useState(false);

      useEffect(() => {
        const handleScroll = () => {
          setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
      }, []);

      useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (activeTab === 'schedule') {
          const realToday = getRealTodayString();
          setTodayStr(realToday);
          setSelectedDate(realToday);
          setScheduleMonth(getMonthString(realToday));
          setCalendarViewMode('month');
        }
        if (activeTab !== 'students') {
          setActiveStudentDetail(null);
          setIsEditingDetail(false);
        }
      }, [activeTab]);

      const tabs = [
        { id: 'schedule', label: '課表', icon: 'calendar', title: '課表' },
        { id: 'revenue', label: '收支', icon: 'revenue', title: '收支' },
        { id: 'students', label: '學員', icon: 'user', title: '學員' },
        { id: 'settings', label: '設定', icon: 'settings', title: '設定' }
      ];

      const currentTabObj = tabs.find(t => t.id === activeTab) || tabs[0];

      const [showDropdownNotif, setShowDropdownNotif] = useState(false);
      const notifRef = useRef(null);

      const navContainerRef = useRef(null);
      const tabRefs = useRef({});
      const [capsuleStyle, setCapsuleStyle] = useState({ left: 0, width: 0, opacity: 0 });

      const updateCapsulePosition = () => {
        const currentTabEl = tabRefs.current[activeTab];
        const containerEl = navContainerRef.current;
        if (currentTabEl && containerEl) {
          const containerRect = containerEl.getBoundingClientRect();
          const tabRect = currentTabEl.getBoundingClientRect();
          const capsuleWidth = Math.max(0, Math.min(tabRect.width - 8, 64));
          const capsuleLeft = (tabRect.left - containerRect.left) + (tabRect.width - capsuleWidth) / 2;
          setCapsuleStyle({ left: capsuleLeft, width: capsuleWidth, opacity: 1 });
        }
      };

      useLayoutEffect(() => {
        updateCapsulePosition();
        window.addEventListener('resize', updateCapsulePosition);
        return () => window.removeEventListener('resize', updateCapsulePosition);
      }, [activeTab]);

      const weekDateRefs = useRef({});

      const scrollToDateInWeek = (dateStr) => {
        if (weekDateRefs.current[dateStr]) {
          weekDateRefs.current[dateStr].scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest'
          });
        }
      };

      const selectDate = (dateStr) => {
        setSelectedDate(dateStr);
        setScheduleMonth(getMonthString(dateStr));
        scrollToDateInWeek(dateStr);
      };

      const handleGoToday = () => {
        const realToday = getRealTodayString();
        setTodayStr(realToday);
        setSelectedDate(realToday);
        setScheduleMonth(getMonthString(realToday));
        scrollToDateInWeek(realToday);
      };

      const switchView = (mode) => {
        setCalendarViewMode(mode);
        const realToday = getRealTodayString();
        setTodayStr(realToday);
        selectDate(realToday);
      };

      useEffect(() => {
        if (calendarViewMode === 'week') {
          const timer = setTimeout(() => {
            scrollToDateInWeek(selectedDate);
          }, 60);
          return () => clearTimeout(timer);
        }
      }, [calendarViewMode, selectedDate]);

      const changeMonthByOffset = (offset) => {
        const [y, m] = scheduleMonth.split('-').map(Number);
        const nextD = new Date(y, m - 1 + offset, 1);
        const ny = nextD.getFullYear();
        const nm = String(nextD.getMonth() + 1).padStart(2, '0');
        const nextMonthStr = `${ny}-${nm}`;

        setMonthSlideDir(offset > 0 ? 'month-slide-next' : 'month-slide-prev');
        setScheduleMonth(nextMonthStr);

        const realToday = getRealTodayString();
        if (nextMonthStr === getMonthString(realToday)) {
          setSelectedDate(realToday);
        } else {
          setSelectedDate(`${nextMonthStr}-01`);
        }
      };

      const handleMonthTouchStart = (e) => {
        touchStartXRef.current = e.touches[0].clientX;
        touchStartYRef.current = e.touches[0].clientY;
      };

      const handleMonthTouchEnd = (e) => {
        const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
        const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
        if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
          if (deltaX < 0) changeMonthByOffset(1);
          else changeMonthByOffset(-1);
        }
      };

      useEffect(() => {
        const handleClickOutside = (e) => {
          if (notifRef.current && !notifRef.current.contains(e.target)) {
            setShowDropdownNotif(false);
          }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }, []);

      const togglePayerExpand = (payerName) => {
        setExpandedPayers(prev => ({ ...prev, [payerName]: !prev[payerName] }));
      };

      useEffect(() => {
        if (activeTab !== 'revenue') setShowAmount(false);
      }, [activeTab]);

      useEffect(() => {
        const interval = setInterval(() => {
          const currentRealToday = getRealTodayString();
          if (currentRealToday !== todayStr) setTodayStr(currentRealToday);
        }, 30000);
        return () => clearInterval(interval);
      }, [todayStr]);

      const getDateOffsetFromBase = (baseStr, offsetDays) => {
        const [y, m, d] = (baseStr || getRealTodayString()).split('-').map(Number);
        const dt = new Date(y, m - 1, d + offsetDays);
        const ny = dt.getFullYear();
        const nm = String(dt.getMonth() + 1).padStart(2, '0');
        const nd = String(dt.getDate()).padStart(2, '0');
        return `${ny}-${nm}-${nd}`;
      };

      const tomorrowStr = useMemo(() => getDateOffsetFromBase(todayStr, 1), [todayStr]);
      const day7Str = useMemo(() => getDateOffsetFromBase(todayStr, 6), [todayStr]);
      const seventhDayStr = day7Str;

      const next7DaysList = useMemo(() => {
        const arr = [];
        for (let i = 0; i < 7; i++) arr.push(getDateOffsetFromBase(todayStr, i));
        return arr;
      }, [todayStr]);
      const next7DaysSet = useMemo(() => new Set(next7DaysList), [next7DaysList]);

      const [courtPayers, setCourtPayers] = useState(() =>
        loadLS('th_badminton_courtPayers', ['待定', 'TH Coach', 'Yan'])
      );
      const [newPayerInput, setNewPayerInput] = useState('');

      const [courseTypes, setCourseTypes] = useState(() =>
        loadLS('th_badminton_courseTypes', [
          { id: '1', name: '1人私教', maxCapacity: 1, duration: '1小時', feeMode: 'per_lesson', defaultCoachFee: 500, defaultCourtFee: 150 },
          { id: '2', name: '2-4人小班', maxCapacity: 4, duration: '2小時', feeMode: 'per_person', defaultCoachFee: 200, defaultCourtFee: 200 },
          { id: '3', name: '5-8人中班', maxCapacity: 8, duration: '2小時', feeMode: 'per_person', defaultCoachFee: 150, defaultCourtFee: 240 },
          { id: '4', name: '8人以上大班', maxCapacity: 12, duration: '2小時', feeMode: 'per_person', defaultCoachFee: 120, defaultCourtFee: 300 },
        ])
      );

      const [editingCourseTypeId, setEditingCourseTypeId] = useState(null);

      const [students, setStudents] = useState(() => {
        const loaded = loadLS('th_badminton_students', [
          { id: 1, name: '張小明', phone: '91234567', level: '近初', notes: '習慣右手，想練高遠球' },
          { id: 2, name: '李阿華', phone: '98765432', level: '初中', notes: '主力練雙打平抽' }
        ]);
        return loaded.map(s => ({ isActive: true, ...s }));
      });

      const [searchQuery, setSearchQuery] = useState('');
      const [studentForm, setStudentForm] = useState({ id: null, name: '', phone: '', level: '新手', notes: '', isActive: true });

      const [showAddStudentModal, setShowAddStudentModal] = useState(false);

      const [schedule, setSchedule] = useState(() =>
        loadLS('th_badminton_schedule', [
          {
            id: 1,
            courseName: '1人私教',
            maxCapacity: 1,
            feeMode: 'per_lesson',
            coachFee: 500,
            courtFee: 150,
            courtPayer: 'TH Coach',
            date: todayStr,
            startTime: '19:00',
            endTime: '20:00',
            court: '中山紀念公園體育館',
            enrolledStudents: [{ name: '張小明', isPaid: false, payMethod: 'FPS' }]
          }
        ])
      );

      useEffect(() => { saveLS('th_badminton_courtPayers', courtPayers); }, [courtPayers]);
      useEffect(() => { saveLS('th_badminton_courseTypes', courseTypes); }, [courseTypes]);
      useEffect(() => { saveLS('th_badminton_students', students); }, [students]);
      useEffect(() => { saveLS('th_badminton_schedule', schedule); }, [schedule]);

      const [autoSyncIOS, setAutoSyncIOS] = useState(() => loadLS('th_badminton_autoSyncIOS', true));
      const [iosShortcutName, setIosShortcutName] = useState(() => loadLS('th_badminton_iosShortcutName', 'TH排課'));
      useEffect(() => { saveLS('th_badminton_autoSyncIOS', autoSyncIOS); }, [autoSyncIOS]);
      useEffect(() => { saveLS('th_badminton_iosShortcutName', iosShortcutName); }, [iosShortcutName]);

      /* ---------- Firebase 雲端同步 ---------- */
      const [cloudUser, setCloudUser] = useState(null);
      const [cloudStatus, setCloudStatus] = useState('未登入');
      const cloudUserRef = useRef(null);
      const cloudReadyRef = useRef(false);
      const applyingRemoteRef = useRef(false);
      const cloudMetaRef = useRef(loadLS('th_badminton_cloudMeta', { updatedAt: 0, hash: '', hasSynced: false }));
      const cloudPayloadRef = useRef(null);
      cloudPayloadRef.current = { schedule, students, courseTypes, courtPayers };
      const cloudHash = (d) => JSON.stringify(d);
      const saveCloudMeta = (m) => { cloudMetaRef.current = m; saveLS('th_badminton_cloudMeta', m); };
      const cloudDocRef = () => window.firebase.firestore().collection('users').doc(cloudUserRef.current.uid).collection('data').doc('main');
      const uploadToCloud = async () => {
        if (!cloudUserRef.current) return;
        const data = cloudPayloadRef.current;
        const updatedAt = Date.now();
        setCloudStatus('同步中…');
        try {
          await cloudDocRef().set({ ...data, updatedAt });
          saveCloudMeta({ updatedAt, hash: cloudHash(data), hasSynced: true });
          setCloudStatus('已同步 ' + new Date(updatedAt).toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit' }));
        } catch (e) {
          console.warn('雲端上傳失敗', e);
          setCloudStatus(navigator.onLine ? '同步失敗，稍後自動再試' : '離線，待有網絡自動同步');
        }
      };
      const applyCloudData = (data, updatedAt) => {
        applyingRemoteRef.current = true;
        if (Array.isArray(data.schedule)) setSchedule(data.schedule);
        if (Array.isArray(data.students)) setStudents(data.students.map(st => ({ isActive: true, ...st })));
        if (Array.isArray(data.courseTypes)) setCourseTypes(data.courseTypes);
        if (Array.isArray(data.courtPayers)) setCourtPayers(data.courtPayers);
        saveCloudMeta({ updatedAt: updatedAt || Date.now(), hash: cloudHash({ schedule: data.schedule, students: data.students, courseTypes: data.courseTypes, courtPayers: data.courtPayers }), hasSynced: true });
        setCloudStatus('已同步 ' + new Date().toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit' }));
        setTimeout(() => { applyingRemoteRef.current = false; }, 800);
      };

      useEffect(() => {
        if (!window.firebase) { setCloudStatus('雲端模組未載入（離線首次開啟）'); return; }
        if (!window.firebase.apps.length) {
          window.firebase.initializeApp({
            apiKey: "AIzaSyDxPBW8h6TTeCCov9pj4qldvI7ONFzXKJY",
            authDomain: "th-badminton.firebaseapp.com",
            projectId: "th-badminton",
            storageBucket: "th-badminton.firebasestorage.app",
            messagingSenderId: "241635108983",
            appId: "1:241635108983:web:fc65bfafcc5e914ed23e72"
          });
        }
        const auth = window.firebase.auth();
        auth.getRedirectResult().catch(e => console.warn('登入轉跳結果', e));
        let unsubDoc = null;
        const unsubAuth = auth.onAuthStateChanged((user) => {
          cloudUserRef.current = user;
          setCloudUser(user ? { email: user.email, uid: user.uid } : null);
          cloudReadyRef.current = false;
          if (unsubDoc) { unsubDoc(); unsubDoc = null; }
          if (!user) { setCloudStatus('未登入'); return; }
          setCloudStatus('連接雲端中…');
          let first = true;
          unsubDoc = cloudDocRef().onSnapshot((snap) => {
            const local = cloudPayloadRef.current;
            const localHash = cloudHash(local);
            if (!snap.exists) {
              cloudReadyRef.current = true;
              if (first) uploadToCloud();
              first = false;
              return;
            }
            const data = snap.data();
            const remote = { schedule: data.schedule, students: data.students, courseTypes: data.courseTypes, courtPayers: data.courtPayers };
            const remoteHash = cloudHash(remote);
            const meta = cloudMetaRef.current;
            if (first) {
              first = false;
              cloudReadyRef.current = true;
              if (remoteHash === localHash) {
                saveCloudMeta({ updatedAt: data.updatedAt || Date.now(), hash: remoteHash, hasSynced: true });
                setCloudStatus('已同步');
              } else if (!meta.hasSynced) {
                if (window.confirm('雲端已經有資料。\n\n撳「確定」：用雲端資料覆蓋呢部機（換新手機用呢個）\n撳「取消」：用呢部機資料覆蓋雲端')) {
                  applyCloudData(remote, data.updatedAt);
                } else {
                  uploadToCloud();
                }
              } else if ((data.updatedAt || 0) > meta.updatedAt) {
                applyCloudData(remote, data.updatedAt);
              } else if (localHash !== meta.hash) {
                uploadToCloud();
              } else {
                setCloudStatus('已同步');
              }
              return;
            }
            if (snap.metadata.hasPendingWrites) return;
            if (remoteHash !== localHash && (data.updatedAt || 0) > cloudMetaRef.current.updatedAt) {
              applyCloudData(remote, data.updatedAt);
            }
          }, (e) => {
            console.warn('雲端監聽失敗', e);
            setCloudStatus('連接雲端失敗');
          });
        });
        return () => { unsubAuth(); if (unsubDoc) unsubDoc(); };
      }, []);

      useEffect(() => {
        if (!cloudUserRef.current || !cloudReadyRef.current || applyingRemoteRef.current) return;
        if (cloudHash(cloudPayloadRef.current) === cloudMetaRef.current.hash) return;
        const t = setTimeout(uploadToCloud, 1200);
        return () => clearTimeout(t);
      }, [schedule, students, courseTypes, courtPayers]);

      const handleCloudLogin = async () => {
        if (!window.firebase) { alert('雲端模組未載入，請連接網絡後重新開啟 app 再試。'); return; }
        const provider = new window.firebase.auth.GoogleAuthProvider();
        try {
          await window.firebase.auth().signInWithPopup(provider);
        } catch (e) {
          try { await window.firebase.auth().signInWithRedirect(provider); }
          catch (e2) { alert('登入失敗：' + (e2.message || e2)); }
        }
      };
      const handleCloudLogout = async () => {
        if (!window.confirm('登出雲端？本機資料會保留，之後改嘅嘢唔會同步上雲。')) return;
        await window.firebase.auth().signOut();
      };

      const [syncNewLessonToIOS, setSyncNewLessonToIOS] = useState(true);
      const [syncEditLessonToIOS, setSyncEditLessonToIOS] = useState(true);

      const [showAddModal, setShowAddModal] = useState(false);
      const [showEditModal, setShowEditModal] = useState(false);
      const [selectedLessonModal, setSelectedLessonModal] = useState(null);

      const [showRenewModal, setShowRenewModal] = useState(false);
      const [renewForm, setRenewForm] = useState({
        originalLesson: null,
        date: '',
        startTime: '19:00',
        endTime: '21:00',
        court: '',
        courtPayer: 'TH Coach',
        keepStudents: true,
        syncToIOS: true
      });

      const [addStudentSelect, setAddStudentSelect] = useState('');
      const [addStudentCustom, setAddStudentCustom] = useState('');

      const [courseTypeForm, setCourseTypeForm] = useState({ name: '', maxCapacity: 4, feeMode: 'per_person', defaultCoachFee: '', defaultCourtFee: '' });

      const [lessonForm, setLessonForm] = useState({
        id: null,
        courseTypeId: '1',
        courseName: '1人私教',
        maxCapacity: 1,
        feeMode: 'per_lesson',
        coachFee: 500,
        courtFee: 150,
        courtPayer: 'TH Coach',
        customCourtPayer: '',
        date: selectedDate,
        startTime: '19:00',
        endTime: '21:00',
        court: ''
      });

      const anyModalOpen = showAddModal || showEditModal || !!selectedLessonModal ||
        showRenewModal || showAddStudentModal;

      useEffect(() => {
        document.body.style.overflow = anyModalOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
      }, [anyModalOpen]);

      useEffect(() => {
        const onKey = (e) => {
          if (e.key !== 'Escape') return;
          if (showAddStudentModal) setShowAddStudentModal(false);
          else if (showRenewModal) setShowRenewModal(false);
          else if (showEditModal) setShowEditModal(false);
          else if (selectedLessonModal) setSelectedLessonModal(null);
          else if (showAddModal) setShowAddModal(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [showAddStudentModal, showRenewModal, showEditModal, selectedLessonModal, showAddModal]);

      const handleAddCourtPayer = () => {
        const trimmed = newPayerInput.trim();
        if (!trimmed) return;
        if (courtPayers.includes(trimmed)) {
          alert('該墊支人已在名單中！');
          return;
        }
        setCourtPayers([...courtPayers, trimmed]);
        setNewPayerInput('');
      };

      const handleDeleteCourtPayer = (payer) => {
        if (payer === '待定') {
          alert('「待定」為系統預設選項，無法刪除！');
          return;
        }
        if (window.confirm(`確定要從名單中刪除墊支人「${payer}」嗎？\n\n提示：刪除此名單不會影響先前已記錄的歷史課堂與收支紀錄。`)) {
          if (window.confirm(`再次確認：您真的要刪除「${payer}」嗎？`)) {
            setCourtPayers(courtPayers.filter(p => p !== payer));
          }
        }
      };

      const isLessonOverlapped = (currentLesson, dayLessons) => {
        const startA = timeToMinutes(currentLesson.startTime || currentLesson.time);
        const endA = timeToMinutes(currentLesson.endTime) || (startA + 60);
        return dayLessons.some(other => {
          if (other.id === currentLesson.id) return false;
          const startB = timeToMinutes(other.startTime || other.time);
          const endB = timeToMinutes(other.endTime) || (startB + 60);
          return startA < endB && startB < endA;
        });
      };

      const handleOpenAddModal = () => {
        const defaultType = courseTypes[0] || { id: '1', name: '1人私教', maxCapacity: 1, feeMode: 'per_lesson', defaultCoachFee: 500, defaultCourtFee: 150 };
        setLessonForm({
          id: null,
          courseTypeId: defaultType.id,
          courseName: defaultType.name,
          maxCapacity: defaultType.maxCapacity,
          feeMode: defaultType.feeMode || 'per_person',
          coachFee: defaultType.defaultCoachFee,
          courtFee: defaultType.defaultCourtFee,
          courtPayer: courtPayers.find(p => p !== '待定') || '待定',
          customCourtPayer: '',
          date: selectedDate,
          startTime: '19:00',
          endTime: '21:00',
          court: ''
        });
        setSyncNewLessonToIOS(autoSyncIOS);
        setShowAddModal(true);
      };

      const getStudentCompletedLessonCount = (studentName) => {
        return schedule.filter(lesson =>
          (lesson.date || '') <= todayStr &&
          (lesson.enrolledStudents || []).some(s => s.name === studentName)
        ).length;
      };

      const openWhatsApp = (phone) => {
        if (!phone) {
          alert('該學員未填寫電話號碼！');
          return;
        }
        let cleanPhone = String(phone).replace(/\D/g, '');
        if (cleanPhone.length === 8) cleanPhone = '852' + cleanPhone;
        window.open(`https://wa.me/${cleanPhone}`, '_blank');
      };

      const extendedDays = useMemo(() => {
        const days = [];
        const [y, m, d] = todayStr.split('-').map(Number);
        for (let i = 0; i < 75; i++) {
          const cur = new Date(y, m - 1, (d - 30) + i);
          const cy = cur.getFullYear();
          const cm = String(cur.getMonth() + 1).padStart(2, '0');
          const dayNum = String(cur.getDate()).padStart(2, '0');
          const formatted = `${cy}-${cm}-${dayNum}`;
          const weekNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
          days.push({ dateStr: formatted, dayNum: Number(dayNum), weekName: weekNames[cur.getDay()] });
        }
        return days;
      }, [todayStr]);

      const getFull6WeeksGrid = (yearMonth) => {
        const [year, month] = yearMonth.split('-').map(Number);
        const firstDayIndex = new Date(year, month - 1, 1).getDay();
        const prevMonthLastDate = new Date(year, month - 1, 0).getDate();
        const currentMonthLastDate = new Date(year, month, 0).getDate();
        const days = [];

        for (let i = firstDayIndex - 1; i >= 0; i--) {
          const pDay = prevMonthLastDate - i;
          const pMonth = month - 1 === 0 ? 12 : month - 1;
          const pYear = month - 1 === 0 ? year - 1 : year;
          days.push({ dateStr: `${pYear}-${String(pMonth).padStart(2, '0')}-${String(pDay).padStart(2, '0')}`, dayNum: pDay, isCurrentMonth: false });
        }
        for (let d = 1; d <= currentMonthLastDate; d++) {
          days.push({ dateStr: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dayNum: d, isCurrentMonth: true });
        }
        let nextDay = 1;
        while (days.length < 42) {
          const nMonth = month + 1 === 13 ? 1 : month + 1;
          const nYear = month + 1 === 13 ? year + 1 : year;
          days.push({ dateStr: `${nYear}-${String(nMonth).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`, dayNum: nextDay, isCurrentMonth: false });
          nextDay++;
        }
        return days;
      };

      const monthGrid = useMemo(() => getFull6WeeksGrid(scheduleMonth), [scheduleMonth]);

      const daySchedule = useMemo(() =>
        schedule
          .filter(item => item.date === selectedDate)
          .sort((a, b) => timeToMinutes(a.startTime || a.time) - timeToMinutes(b.startTime || b.time)),
      [schedule, selectedDate]);

      const realTodayStr = todayStr;
      const tomorrowLessons = useMemo(() => schedule.filter(item => item.date === tomorrowStr), [schedule, tomorrowStr]);
      const day7Lessons = useMemo(() => schedule.filter(item => item.date === day7Str), [schedule, day7Str]);

      const monthlyStats = useMemo(() => {
        const list = schedule
          .filter(item => (item.date || '').startsWith(revenueMonth))
          .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0) || timeToMinutes(a.startTime || a.time) - timeToMinutes(b.startTime || b.time));

        let estimatedIncome = 0;
        let totalIncome = 0;
        let totalExpense = 0;
        const paymentMethodStats = { FPS: 0, PayMe: 0, 現金: 0, 銀行轉帳: 0 };

        list.forEach(item => {
          const totalFee = calculateTotalFee(item);
          estimatedIncome += totalFee;
          totalExpense += (Number(item.courtFee) || 0);

          const studentsList = item.enrolledStudents || [];
          if ((item.date || '') <= todayStr && studentsList.length > 0) {
            const coach = Number(item.coachFee) || 0;
            const court = Number(item.courtFee) || 0;
            const totalCount = studentsList.length;

            if (item.feeMode === 'per_person') {
              studentsList.forEach(st => {
                if (st.isPaid) {
                  const perPersonCourt = totalCount > 0 ? court / totalCount : 0;
                  const amt = coach + perPersonCourt;
                  totalIncome += amt;
                  const method = st.payMethod || 'FPS';
                  paymentMethodStats[method] = (paymentMethodStats[method] || 0) + amt;
                }
              });
            } else {
              const paidCount = studentsList.filter(st => st.isPaid).length;
              if (paidCount > 0) {
                const portion = (paidCount / totalCount) * totalFee;
                totalIncome += portion;
                studentsList.forEach(st => {
                  if (st.isPaid) {
                    const method = st.payMethod || 'FPS';
                    paymentMethodStats[method] = (paymentMethodStats[method] || 0) + (totalFee / totalCount);
                  }
                });
              }
            }
          }
        });

        return {
          list,
          estimatedIncome,
          totalIncome,
          totalExpense,
          paymentMethodStats,
          netProfit: totalIncome - totalExpense
        };
      }, [schedule, revenueMonth, todayStr]);

      const {
        list: monthlySchedule,
        estimatedIncome,
        totalIncome,
        totalExpense,
        paymentMethodStats,
        netProfit
      } = monthlyStats;

      const yearlyStats = useMemo(() => {
        if (revenueViewMode !== 'year') return null;
        const list = schedule.filter(item => (item.date || '').startsWith(selectedYear));
        let expected = 0;
        let income = 0;
        let expense = 0;

        const breakdown = Array.from({ length: 12 }, (_, i) => {
          const mStr = `${selectedYear}-${String(i + 1).padStart(2, '0')}`;
          const mLessons = list.filter(item => (item.date || '').startsWith(mStr));
          let mExp = 0, mInc = 0, mCost = 0;

          mLessons.forEach(item => {
            mExp += calculateTotalFee(item);
            mCost += (Number(item.courtFee) || 0);
            if ((item.date || '') <= todayStr && (item.enrolledStudents || []).length > 0) {
              mInc += getLessonReceivedIncome(item);
            }
          });

          expected += mExp;
          income += mInc;
          expense += mCost;

          return {
            monthStr: mStr,
            monthNum: i + 1,
            lessonsCount: mLessons.length,
            expectedIncome: mExp,
            totalIncome: mInc,
            totalExpense: mCost,
            net: mInc - mCost
          };
        });

        return { expected, income, expense, breakdown, net: income - expense };
      }, [schedule, selectedYear, revenueViewMode, todayStr]);

      const yearlyExpectedIncome = yearlyStats ? yearlyStats.expected : 0;
      const yearlyTotalIncome = yearlyStats ? yearlyStats.income : 0;
      const yearlyTotalExpense = yearlyStats ? yearlyStats.expense : 0;
      const monthlyBreakdown = yearlyStats ? yearlyStats.breakdown : [];
      const yearlyNetProfit = yearlyStats ? yearlyStats.net : 0;

      const sortedPayerGroups = useMemo(() => {
        const acc = {};
        monthlySchedule
          .filter(item => (Number(item.courtFee) || 0) > 0)
          .forEach(item => {
            const rawPayer = (item.courtPayer || '').trim();
            const payerKey = (!rawPayer || rawPayer === '待定' || rawPayer === '未定' || rawPayer === '未填寫') ? '待定' : rawPayer;
            if (!acc[payerKey]) acc[payerKey] = { payerName: payerKey, total: 0, items: [] };
            acc[payerKey].total += Number(item.courtFee) || 0;
            acc[payerKey].items.push(item);
          });
        return Object.values(acc).sort((a, b) => {
          if (a.payerName === '待定') return 1;
          if (b.payerName === '待定') return -1;
          return a.payerName.localeCompare(b.payerName, 'zh-HK');
        });
      }, [monthlySchedule]);

      const handleCopyWhatsAppSummary = () => {
        const unpaidDetails = [];
        monthlySchedule.forEach(lesson => {
          const studentsList = lesson.enrolledStudents || [];
          studentsList.forEach(st => {
            if (!st.isPaid) {
              unpaidDetails.push(`• ${(lesson.date || '').substring(5)} ${st.name} (${lesson.courseName})`);
            }
          });
        });

        const lines = [
          `🏸 *TH BADMINTON 月度財務摘要 (${revenueMonth})*`,
          `------------------------------`,
          `📅 總堂數：${monthlySchedule.length} 堂`,
          `💰 預計收入：HK$${estimatedIncome.toFixed(0)}`,
          `💵 實收收入：HK$${totalIncome.toFixed(0)}`,
          `🏟️ 場地支出：HK$${totalExpense.toFixed(0)}`,
          `✨ 純利潤：HK$${netProfit.toFixed(0)}`,
          `------------------------------`,
          `💳 *收款方式小計*：`,
          `FPS: HK$${paymentMethodStats.FPS.toFixed(0)} | PayMe: HK$${paymentMethodStats.PayMe.toFixed(0)}`,
          `現金: HK$${paymentMethodStats.現金.toFixed(0)} | 轉帳: HK$${paymentMethodStats.銀行轉帳.toFixed(0)}`,
          `------------------------------`,
          `⚠️ *未收學費名單 (${unpaidDetails.length} 筆)*：`,
          unpaidDetails.length > 0 ? unpaidDetails.join('\n') : '全月學費已收齊！🎉'
        ];

        const text = lines.join('\n');
        navigator.clipboard.writeText(text).then(() => {
          alert('已成功複製 WhatsApp 摘要！可直接貼上發送或備忘。');
        }).catch(() => {
          alert('複製失敗，請手動選取複製');
        });
      };

      const handleExportCSVReport = () => {
        if (monthlySchedule.length === 0) {
          alert('本月份沒有課堂紀錄可匯出！');
          return;
        }

        const csvCell = (val) => {
          let s = String(val === null || val === undefined ? '' : val);
          if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
          if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
          return s;
        };

        const headers = ['課堂編號', '日期', '時間', '課程種類', '場地', '計費模式', '教練費', '場地費', '墊支人', '預計總收費', '實收金額', '學員名單及狀態'];
        const rows = monthlySchedule.map(item => {
          const totalFee = calculateTotalFee(item);
          const recFee = getLessonReceivedIncome(item);
          const studentSummary = (item.enrolledStudents || []).map(s => `${s.name}(${s.isPaid ? '已付' : '未付'}-${s.payMethod || 'FPS'})`).join('; ');

          return [
            csvCell(item.id),
            csvCell(item.date),
            csvCell(`${item.startTime || item.time || ''}-${item.endTime}`),
            csvCell(item.courseName),
            csvCell(item.court || ''),
            csvCell(item.feeMode === 'per_person' ? '每人收費' : '整堂收費'),
            csvCell(item.coachFee),
            csvCell(item.courtFee),
            csvCell(item.courtPayer || '待定'),
            csvCell(totalFee),
            csvCell(recFee),
            csvCell(studentSummary)
          ].join(',');
        });

        const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `TH_Badminton_Report_${revenueMonth}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      const handleCancelLesson = (lessonId) => {
        const targetLesson = schedule.find(s => s.id === lessonId);
        if (window.confirm("確定要取消這堂課嗎？所有學員紀錄將會移除。")) {
          const nextSchedule = schedule.filter(s => s.id !== lessonId);
          saveLS('th_badminton_schedule', nextSchedule);
          setSchedule(nextSchedule);
          if (selectedLessonModal && selectedLessonModal.id === lessonId) {
            setSelectedLessonModal(null);
          }
          if (autoSyncIOS && targetLesson) {
            setTimeout(() => syncToIOSShortcut(targetLesson, false, 'delete'), 150);
          }
        }
      };

      const handleSaveLesson = (e) => {
        e.preventDefault();

        if (timeToMinutes(lessonForm.endTime) <= timeToMinutes(lessonForm.startTime)) {
          alert('結束時間必須晚於開始時間（暫不支援跨午夜課程）');
          return;
        }

        let finalCourtPayer = lessonForm.courtPayer;
        if (lessonForm.courtPayer === '__CUSTOM__') {
          const customPayer = lessonForm.customCourtPayer.trim();
          if (!customPayer) {
            alert('請輸入新墊支人姓名！');
            return;
          }
          finalCourtPayer = customPayer;
          if (!courtPayers.includes(customPayer)) {
            setCourtPayers([...courtPayers, customPayer]);
          }
        }

        if (lessonForm.id) {
          let updatedLesson = null;
          const nextSchedule = schedule.map(item => {
            if (item.id === lessonForm.id) {
              updatedLesson = {
                ...item,
                courseName: lessonForm.courseName,
                maxCapacity: Number(lessonForm.maxCapacity),
                feeMode: lessonForm.feeMode,
                coachFee: Number(lessonForm.coachFee),
                courtFee: Number(lessonForm.courtFee),
                courtPayer: finalCourtPayer || '待定',
                date: lessonForm.date,
                startTime: lessonForm.startTime,
                endTime: lessonForm.endTime,
                court: lessonForm.court
              };
              return updatedLesson;
            }
            return item;
          });
          saveLS('th_badminton_schedule', nextSchedule);
          setSchedule(nextSchedule);
          setShowEditModal(false);
          setSelectedLessonModal(null);

          if (syncEditLessonToIOS && updatedLesson) {
            setTimeout(() => syncToIOSShortcut(updatedLesson, false, 'save'), 150);
          }
        } else {
          const newLesson = {
            id: Date.now(),
            courseName: lessonForm.courseName,
            maxCapacity: Number(lessonForm.maxCapacity),
            feeMode: lessonForm.feeMode,
            coachFee: Number(lessonForm.coachFee),
            courtFee: Number(lessonForm.courtFee),
            courtPayer: finalCourtPayer || '待定',
            date: lessonForm.date,
            startTime: lessonForm.startTime,
            endTime: lessonForm.endTime,
            court: lessonForm.court || '未定場地',
            enrolledStudents: []
          };
          const nextSchedule = [...schedule, newLesson];
          saveLS('th_badminton_schedule', nextSchedule);
          setSchedule(nextSchedule);
          setShowAddModal(false);

          if (syncNewLessonToIOS) {
            setTimeout(() => syncToIOSShortcut(newLesson, false), 150);
          }
        }
      };

      const handleAddStudentToLesson = () => {
        if (!selectedLessonModal) return;

        let targetName = addStudentSelect;
        if (addStudentSelect === '__CUSTOM__') {
          targetName = addStudentCustom.trim();
          if (!targetName) { alert('請輸入新學員姓名！'); return; }
          if (!students.some(s => s.name === targetName)) {
            setStudents(prev => [...prev, { id: Date.now(), name: targetName, phone: '', level: '新手', notes: '透過課堂快速新增', isActive: true }]);
          }
        }

        if (!targetName) { alert('請選擇或輸入學員姓名！'); return; }

        const currentStudents = selectedLessonModal.enrolledStudents || [];
        if (currentStudents.some(s => s.name === targetName)) { alert('該學員已在名單中！'); return; }
        if (currentStudents.length >= selectedLessonModal.maxCapacity) { alert('該課節人數已滿！'); return; }

        const updatedStudents = [...currentStudents, { name: targetName, isPaid: false, payMethod: 'FPS' }];
        const updatedLesson = { ...selectedLessonModal, enrolledStudents: updatedStudents };

        setSchedule(schedule.map(s => s.id === updatedLesson.id ? updatedLesson : s));
        setSelectedLessonModal(updatedLesson);
        setAddStudentSelect('');
        setAddStudentCustom('');
      };

      const handleRemoveStudentFromLesson = (studentName) => {
        if (!selectedLessonModal) return;
        const currentStudents = selectedLessonModal.enrolledStudents || [];
        const updatedStudents = currentStudents.filter(s => s.name !== studentName);
        const updatedLesson = { ...selectedLessonModal, enrolledStudents: updatedStudents };
        setSchedule(schedule.map(s => s.id === updatedLesson.id ? updatedLesson : s));
        setSelectedLessonModal(updatedLesson);
      };

      const handleTogglePaidStatus = (studentName) => {
        if (!selectedLessonModal) return;
        const currentStudents = selectedLessonModal.enrolledStudents || [];
        const updatedStudents = currentStudents.map(s =>
          s.name === studentName ? { ...s, isPaid: !s.isPaid } : s
        );
        const updatedLesson = { ...selectedLessonModal, enrolledStudents: updatedStudents };
        setSchedule(schedule.map(s => s.id === updatedLesson.id ? updatedLesson : s));
        setSelectedLessonModal(updatedLesson);
      };

      const handleUpdatePayMethod = (studentName, payMethod) => {
        if (!selectedLessonModal) return;
        const currentStudents = selectedLessonModal.enrolledStudents || [];
        const updatedStudents = currentStudents.map(s =>
          s.name === studentName ? { ...s, payMethod } : s
        );
        const updatedLesson = { ...selectedLessonModal, enrolledStudents: updatedStudents };
        setSchedule(schedule.map(s => s.id === updatedLesson.id ? updatedLesson : s));
        setSelectedLessonModal(updatedLesson);
      };

      const handleOpenRenewModal = (item) => {
        const nextDateStr = getDateOffsetFromBase(item.date, 7);
        setRenewForm({
          originalLesson: item,
          date: nextDateStr,
          startTime: item.startTime || item.time || '19:00',
          endTime: item.endTime || '21:00',
          court: item.court || '',
          courtPayer: item.courtPayer || 'TH Coach',
          keepStudents: true,
          syncToIOS: autoSyncIOS
        });
        setShowRenewModal(true);
      };

      const handleConfirmRenewLesson = (e) => {
        e.preventDefault();

        if (timeToMinutes(renewForm.endTime) <= timeToMinutes(renewForm.startTime)) {
          alert('結束時間必須晚於開始時間（暫不支援跨午夜課程）');
          return;
        }

        const item = renewForm.originalLesson;
        if (!item) return;

        const currentStudents = item.enrolledStudents || [];
        const updatedStudents = renewForm.keepStudents
          ? currentStudents.map(s => ({ ...s, isPaid: false }))
          : [];

        const newLesson = {
          ...item,
          id: Date.now(),
          date: renewForm.date,
          startTime: renewForm.startTime,
          endTime: renewForm.endTime,
          court: renewForm.court,
          courtPayer: renewForm.courtPayer,
          enrolledStudents: updatedStudents
        };

        const nextSchedule = [...schedule, newLesson];
        saveLS('th_badminton_schedule', nextSchedule);
        setSchedule(nextSchedule);
        setShowRenewModal(false);
        setSelectedLessonModal(null);
        if (renewForm.syncToIOS && isIOSDevice()) {
          setTimeout(() => syncToIOSShortcut(newLesson, false), 150);
        } else {
          alert(`成功續堂！已排定於 ${renewForm.date} (${renewForm.startTime}-${renewForm.endTime})`);
        }
      };

      const isIOSDevice = () => {
        return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      };

      const syncToIOSShortcut = (item, allowFallbackICS = true, action = 'save') => {
        if (!isIOSDevice()) {
          if (allowFallbackICS && action !== 'delete') {
            addToAppleCalendar(item);
          }
          return;
        }

        const studentsList = item.enrolledStudents || [];
        const studentListStr = studentsList.map(s => s.name).join('、') || '尚無學員';
        const totalFee = calculateTotalFee(item);
        const lessonTag = `TH_ID:${item.id || 'TEST'}`;

        const payload = {
          action,
          id: lessonTag,
          title: `🏸 ${item.courseName} (${studentsList.length}/${item.maxCapacity}人)`,
          start: `${item.date} ${item.startTime || item.time || '00:00'}`,
          end: `${item.date} ${item.endTime || item.startTime || '00:00'}`,
          location: item.court || '體育館',
          notes: `學員：${studentListStr}\n計費模式：${item.feeMode === 'per_person' ? '每人學費' : '整堂學費'}\n課堂費：HK$${item.coachFee}\n場地費：HK$${item.courtFee}\n預計總學費：HK$${totalFee}\n\n${lessonTag}`
        };

        const shortcutName = encodeURIComponent((iosShortcutName || 'TH排課').trim());
        const textData = encodeURIComponent(JSON.stringify(payload));
        window.location.href = `shortcuts://run-shortcut?name=${shortcutName}&input=text&text=${textData}`;
      };

      const addToAppleCalendar = (item) => {
        const dateStr = (item.date || '').replace(/-/g, '');
        const startT = (item.startTime || item.time || '00:00').replace(':', '') + '00';
        const endT = (item.endTime || item.startTime || item.time || '00:00').replace(':', '') + '00';

        const startDT = `${dateStr}T${startT}`;
        const endDT = `${dateStr}T${endT}`;

        const studentsList = item.enrolledStudents || [];
        const studentListStr = studentsList.map(s => s.name).join('、') || '尚無學員';
        const totalFee = calculateTotalFee(item);

        const escapeICS = (s) => String(s || '')
          .replace(/\\/g, '\\\\')
          .replace(/;/g, '\\;')
          .replace(/,/g, '\\,')
          .replace(/\n/g, '\\n');

        const icsContent = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//TH.badminton App//EN',
          'CALSCALE:GREGORIAN',
          'BEGIN:VEVENT',
          `SUMMARY:${escapeICS('🏸 ' + item.courseName + ' (' + studentsList.length + '/' + item.maxCapacity + '人)')}`,
          `DESCRIPTION:${escapeICS('學員：' + studentListStr + '\n計費模式：' + (item.feeMode === 'per_person' ? '每人學費' : '整堂學費') + '\n課堂費：HK$' + item.coachFee + '\n場地費：HK$' + item.courtFee + '\n預計總學費：HK$' + totalFee)}`,
          `LOCATION:${escapeICS(item.court || '體育館')}`,
          `DTSTART;TZID=Asia/Hong_Kong:${startDT}`,
          `DTEND;TZID=Asia/Hong_Kong:${endDT}`,
          'END:VEVENT',
          'END:VCALENDAR'
        ].join('\r\n');

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `badminton_${item.date}.ics`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      const handleSaveStudent = (e) => {
        e.preventDefault();
        if (!studentForm.name) return;
        setStudents([...students, { ...studentForm, id: Date.now() }]);
        setShowAddStudentModal(false);
        setStudentForm({ id: null, name: '', phone: '', level: '新手', notes: '', isActive: true });
      };

      const handleInlineSaveStudent = (e) => {
        e.preventDefault();
        if (!studentForm.name) return;

        const oldName = activeStudentDetail.name;

        setStudents(students.map(s => s.id === studentForm.id ? { ...studentForm } : s));

        if (oldName !== studentForm.name) {
          setSchedule(prev => prev.map(l => ({
            ...l,
            enrolledStudents: (l.enrolledStudents || []).map(st =>
              st.name === oldName ? { ...st, name: studentForm.name } : st
            )
          })));
        }

        setActiveStudentDetail({ ...studentForm });
        setIsEditingDetail(false);
      };

      const handleDeleteStudent = (studentId, studentName) => {
        if (window.confirm(`確定要刪除學員「${studentName}」嗎？此操作無法撤銷。`)) {
          setStudents(students.filter(s => s.id !== studentId));
          setActiveStudentDetail(null);
        }
      };

      const handleSaveCourseType = (e) => {
        e.preventDefault();
        if (!courseTypeForm.name || !courseTypeForm.defaultCoachFee) return;

        if (editingCourseTypeId) {
          setCourseTypes(courseTypes.map(c => c.id === editingCourseTypeId ? {
            ...c,
            name: courseTypeForm.name,
            maxCapacity: Number(courseTypeForm.maxCapacity),
            feeMode: courseTypeForm.feeMode,
            defaultCoachFee: Number(courseTypeForm.defaultCoachFee),
            defaultCourtFee: Number(courseTypeForm.defaultCourtFee || 0)
          } : c));
          setEditingCourseTypeId(null);
        } else {
          setCourseTypes([...courseTypes, {
            id: String(Date.now()),
            name: courseTypeForm.name,
            maxCapacity: Number(courseTypeForm.maxCapacity),
            feeMode: courseTypeForm.feeMode,
            duration: '2小時',
            defaultCoachFee: Number(courseTypeForm.defaultCoachFee),
            defaultCourtFee: Number(courseTypeForm.defaultCourtFee || 0)
          }]);
        }
        setCourseTypeForm({ name: '', maxCapacity: 4, feeMode: 'per_person', defaultCoachFee: '', defaultCourtFee: '' });
      };

      const exportBackupData = () => {
        const data = { courtPayers, courseTypes, students, schedule, exportDate: new Date().toLocaleString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `th_badminton_backup_${getRealTodayString()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      const importBackupData = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const imported = JSON.parse(evt.target.result);
            if (confirm('確定要還原備份嗎？這將會覆蓋現有資料！')) {
              if (imported.courtPayers) setCourtPayers(imported.courtPayers);
              if (imported.courseTypes) setCourseTypes(imported.courseTypes);
              if (imported.students) {
                const mappedStudents = imported.students.map(s => ({ isActive: true, ...s }));
                setStudents(mappedStudents);
              }
              if (imported.schedule) setSchedule(imported.schedule);
              alert('資料成功還原！');
            }
          } catch (err) { alert('檔案格式錯誤！'); }
        };
        reader.readAsText(file);
      };

      const handleStartTimeChange = (newStart) => {
        const oldStartMins = timeToMinutes(lessonForm.startTime);
        const oldEndMins = timeToMinutes(lessonForm.endTime);
        const duration = oldEndMins > oldStartMins ? (oldEndMins - oldStartMins) : 60;

        const newStartMins = timeToMinutes(newStart);
        const newEndMins = newStartMins + duration;

        if (newEndMins >= 24 * 60) {
          setLessonForm(prev => ({ ...prev, startTime: newStart }));
          return;
        }

        setLessonForm(prev => ({
          ...prev,
          startTime: newStart,
          endTime: minutesToTime(newEndMins)
        }));
      };

      const inputStyle = { 
        width: '100%', 
        minWidth: 0, 
        WebkitAppearance: 'none', 
        appearance: 'none',
        padding: '10px 12px', 
        borderRadius: '12px', 
        border: `1px solid ${theme.inputBorder}`, 
        backgroundColor: theme.inputBg, 
        color: theme.inputText, 
        boxSizing: 'border-box', 
        fontSize: '16px',
        outline: 'none' 
      };
      
      const cardStyle = { backgroundColor: theme.cardBg, color: theme.textPrimary, padding: '16px', borderRadius: '28px', marginBottom: '16px', boxSizing: 'border-box', width: '100%', boxShadow: theme.shadow, border: `1px solid ${theme.border}` };
      const weekLabels = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

      const icons = {
        shuttlecock: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 7-3 3-3-3 3-7z"/><path d="M9 12l-5 8h16l-5-8"/><line x1="12" y1="12" x2="12" y2="22"/></svg>,
        calendar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
        revenue: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
        user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
        settings: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>,
        sun: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
        moon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
        bell: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
        whatsapp: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>,
        plus: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
        money: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
        location: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>,
        calendarPlus: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/></svg>,
        xCircle: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
        search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
        edit: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
        trash: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
        refresh: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
        download: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
        upload: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
        warning: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
        lightbulb: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14z"/></svg>,
        eye: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
        eyeOff: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
        close: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
        fileText: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
      };

      const closeButtonStyle = {
        border: 'none',
        backgroundColor: isDarkMode ? '#333' : '#e5e5ea',
        color: theme.textPrimary,
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer'
      };

      const formatAmount = (num) => showAmount ? `$${Number(num).toFixed(0)}` : '****';

      const renderWeek = () => {
        return (
          <div className="no-scrollbar" style={{ display: 'flex', overflowX: 'auto', gap: '8px', paddingBottom: '4px', scrollBehavior: 'smooth' }}>
            {extendedDays.map(({ dateStr, dayNum, weekName }) => {
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === realTodayStr;
              const isWithin7Days = next7DaysSet.has(dateStr);
              const isSeventhDay = dateStr === seventhDayStr;
              const hasLesson = schedule.some(s => s.date === dateStr);

              let bgColor = isDarkMode ? '#1e1e1e' : '#ffffff';
              let textColor = theme.textPrimary;
              let subColor = theme.textSecondary;

              if (isSelected) {
                bgColor = '#0071e3'; textColor = '#ffffff'; subColor = 'rgba(255,255,255,0.85)';
              } else if (isToday) {
                textColor = '#ff3b30'; subColor = '#ff3b30';
              } else if (isSeventhDay) {
                bgColor = isDarkMode ? '#3d2612' : '#fff3e0'; textColor = '#d97706'; subColor = '#d97706';
              } else if (isWithin7Days) {
                bgColor = isDarkMode ? '#241b12' : '#fdf8f2'; textColor = isDarkMode ? '#f6ad55' : '#b45309'; subColor = '#d97706';
              }

              let borderStyle = `1px solid ${theme.border}`;
              if (isSelected) borderStyle = '1px solid #0071e3';
              else if (isToday) borderStyle = '1.5px solid #ff3b30';
              else if (isSeventhDay) borderStyle = '1.5px solid #d97706';
              else if (isWithin7Days) borderStyle = '1px solid #f6ad55';

              return (
                <div
                  key={dateStr}
                  ref={el => weekDateRefs.current[dateStr] = el}
                  onClick={() => selectDate(dateStr)}
                  style={{
                    flexShrink: 0, width: '52px', height: '72px', borderRadius: '16px',
                    backgroundColor: bgColor, color: textColor,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: isSelected ? '0 4px 12px rgba(0, 113, 227, 0.25)' : theme.shadow,
                    border: borderStyle,
                    transition: 'all 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
                    position: 'relative', userSelect: 'none'
                  }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: subColor, textTransform: 'uppercase' }}>{weekName}</span>
                  <span style={{ fontSize: '20px', fontWeight: '700', marginTop: '2px' }}>{dayNum}</span>
                  {hasLesson && (
                    <div style={{
                      width: '5px', height: '5px', borderRadius: '50%',
                      backgroundColor: isSelected ? '#ffffff' : '#0071e3',
                      position: 'absolute', bottom: '6px'
                    }} />
                  )}
                </div>
              );
            })}
          </div>
        );
      };

      const renderMonth = () => {
        return (
          <div
            onTouchStart={handleMonthTouchStart}
            onTouchEnd={handleMonthTouchEnd}
            style={{
              backgroundColor: theme.cardBg, borderRadius: '28px', padding: '14px',
              boxShadow: theme.shadow, border: `1px solid ${theme.border}`, touchAction: 'pan-y'
            }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: theme.textSecondary, marginBottom: '8px' }}>
              {weekLabels.map((w, idx) => <div key={idx}>{w}</div>)}
            </div>
            <div
              key={scheduleMonth}
              className={monthSlideDir}
              onAnimationEnd={() => setMonthSlideDir('')}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center' }}>
              {monthGrid.map(({ dateStr, dayNum, isCurrentMonth }) => {
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === realTodayStr;
                const isWithin7Days = next7DaysSet.has(dateStr);
                const isSeventhDay = dateStr === seventhDayStr;
                const hasLesson = schedule.some(s => s.date === dateStr);

                let bgColor = isDarkMode ? '#252525' : '#fafafa';
                let textColor = isCurrentMonth ? theme.textPrimary : theme.textMuted;
                let borderColor = theme.border;

                if (isSelected) {
                  bgColor = '#0071e3'; textColor = '#ffffff'; borderColor = '#0071e3';
                } else if (isToday) {
                  textColor = '#ff3b30'; borderColor = '#ff3b30';
                } else if (isSeventhDay) {
                  bgColor = isDarkMode ? '#3d2612' : '#fff3e0'; textColor = '#d97706'; borderColor = '#d97706';
                } else if (isWithin7Days) {
                  bgColor = isDarkMode ? '#241b12' : '#fdf8f2'; textColor = isDarkMode ? '#f6ad55' : '#b45309'; borderColor = '#f6ad55';
                }

                return (
                  <div
                    key={dateStr}
                    onClick={() => selectDate(dateStr)}
                    style={{
                      height: '36px',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      backgroundColor: bgColor, color: textColor,
                      fontSize: '14px',
                      fontWeight: isSelected || isToday || isWithin7Days ? '700' : '500',
                      borderRadius: '12px', cursor: 'pointer', position: 'relative',
                      opacity: isCurrentMonth || isWithin7Days ? 1 : 0.35,
                      border: `1.5px solid ${borderColor}`,
                      boxShadow: isSelected ? '0 4px 12px rgba(0, 113, 227, 0.3)' : 'none',
                      transition: 'background-color 0.15s, border 0.15s, color 0.15s'
                    }}>
                    {dayNum}
                    {hasLesson && (
                      <div style={{
                        width: '3.5px', height: '3.5px', borderRadius: '50%',
                        backgroundColor: isSelected ? '#ffffff' : '#0071e3',
                        position: 'absolute', bottom: '3px'
                      }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      };

      const renderTodo = () => {
        const [year, month, day] = selectedDate.split('-');
        const formattedTitle = `${year}-${month}-${day} 的課節`;

        return (
          <div className="apple-fade-in">
            <button
              onClick={handleOpenAddModal}
              style={{ width: '100%', padding: '14px', backgroundColor: '#34c759', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', marginBottom: '16px', boxShadow: '0 4px 16px rgba(52, 199, 89, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              {icons.plus} 新增課堂
            </button>

            <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: '700', color: theme.textPrimary, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {icons.calendar} {formattedTitle}
              </span>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: theme.textSecondary, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {icons.lightbulb} 點擊卡片加學員 / 管理
                </span>
                <button
                  onClick={() => setShowScheduleAmount(!showScheduleAmount)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '24px', height: '24px', borderRadius: '8px',
                    backgroundColor: showScheduleAmount ? theme.inputBg : '#0071e3',
                    color: showScheduleAmount ? theme.textPrimary : '#fff',
                    border: 'none', cursor: 'pointer', padding: 0,
                    boxShadow: showScheduleAmount ? 'none' : '0 2px 8px rgba(0,113,227,0.2)'
                  }}
                  title={showScheduleAmount ? '隱藏金額' : '顯示金額'}>
                  {showScheduleAmount ? icons.eyeOff : icons.eye}
                </button>
              </div>
            </div>

            {daySchedule.length === 0 ? (
              <div style={{ ...cardStyle, textAlign: 'center', color: theme.textMuted, padding: '24px', fontSize: '14px' }}>
                今天沒有排課記錄
              </div>
            ) : (
              daySchedule.map(item => {
                const totalFee = calculateTotalFee(item);
                const overlapped = isLessonOverlapped(item, daySchedule);
                const studentsList = item.enrolledStudents || [];

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedLessonModal(item)}
                    style={{
                      ...cardStyle,
                      borderLeft: overlapped ? '5px solid #ff3b30' : '5px solid #0071e3',
                      border: overlapped ? '1.5px solid #ff3b30' : `1px solid ${theme.border}`,
                      backgroundColor: overlapped ? (isDarkMode ? '#3a1c1c' : '#fff2f2') : theme.cardBg,
                      cursor: 'pointer', userSelect: 'none', position: 'relative'
                    }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '16px', fontWeight: '700', color: overlapped ? '#ff3b30' : theme.textPrimary, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {icons.shuttlecock} {item.courseName}
                      </strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {overlapped && (
                          <span style={{ fontSize: '12px', backgroundColor: '#ff3b30', color: '#fff', padding: '2px 6px', borderRadius: '8px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            {icons.warning} 時間重疊
                          </span>
                        )}
                        <span style={{ fontSize: '14px', fontWeight: '700', color: isDarkMode ? '#30d158' : '#34c759' }}>
                          {showScheduleAmount ? `HK$ ${totalFee}` : 'HK$ ****'}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: '14px', color: theme.textSecondary, margin: '8px 0', lineHeight: '1.5' }}>
                      <div>{icons.calendar} <strong>{item.startTime || item.time}{item.endTime ? ` - ${item.endTime}` : ''}</strong></div>
                      <div>{icons.location} {item.court || '體育館'}</div>
                    </div>

                    <div style={{ fontSize: '14px', color: theme.textPrimary, marginTop: '10px', paddingTop: '8px', borderTop: `1px solid ${theme.border}` }}>
                      <strong>學員：</strong> {studentsList.length > 0 ? studentsList.map(s => (
                        <span key={s.name} style={{ marginRight: '10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: s.isPaid ? '#34c759' : '#ff3b30', display: 'inline-block' }}></span>
                          {s.name}
                        </span>
                      )) : '尚無學員報名'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); syncToIOSShortcut(item, true); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', backgroundColor: '#e0f2fe', color: '#0284c7', border: 'none', borderRadius: '12px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                        {icons.calendarPlus} 同步日曆
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCancelLesson(item.id); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', backgroundColor: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '12px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                        {icons.xCircle} 取消
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );
      };

      return (
        <div style={{
          maxWidth: '480px', margin: '0 auto',
          paddingTop: 'calc(10px + env(safe-area-inset-top, 10px))',
          paddingLeft: '16px', paddingRight: '16px',
          paddingBottom: 'calc(100px + env(safe-area-inset-bottom, 20px))',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif',
          backgroundColor: theme.bg, color: theme.textPrimary, minHeight: '100vh', boxSizing: 'border-box',
          transition: 'background-color 0.2s, color 0.2s'
        }}>
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0,
            height: 'calc(44px + env(safe-area-inset-top, 0px))',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            backgroundColor: isDarkMode ? 'rgba(18, 18, 18, 0.8)' : 'rgba(245, 245, 247, 0.8)',
            backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
            borderBottom: `1px solid ${theme.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1500,
            opacity: scrolled ? 1 : 0,
            pointerEvents: scrolled ? 'auto' : 'none',
            transform: scrolled ? 'translateY(0)' : 'translateY(-10px)',
            transition: 'opacity 0.25s ease-out, transform 0.25s ease-out',
            maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box'
          }}>
            <span style={{ fontSize: '16px', fontWeight: '700', color: theme.textPrimary, letterSpacing: '-0.3px' }}>
              {currentTabObj.title}
            </span>
          </div>

          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '16px', position: 'relative', zIndex: 1100, minHeight: '38px' }}>
            <h1 style={{
              margin: 0, fontSize: '28px', fontWeight: '700', color: theme.textPrimary, letterSpacing: '-0.8px',
              opacity: scrolled ? 0 : 1,
              transform: scrolled ? 'translateY(-6px)' : 'translateY(0)',
              transition: 'opacity 0.2s ease-out, transform 0.2s ease-out',
              pointerEvents: scrolled ? 'none' : 'auto'
            }}>
              {currentTabObj.title}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div ref={notifRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowDropdownNotif(!showDropdownNotif)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px',
                    backgroundColor: theme.cardBg, color: '#ff9500', border: `1px solid ${theme.border}`,
                    borderRadius: '50%', cursor: 'pointer', boxShadow: theme.shadow
                  }}
                  title="課堂提醒">
                  {icons.bell}
                </button>

                {showDropdownNotif && (
                  <div style={{
                    position: 'absolute', right: 0, top: '42px', width: '300px',
                    backgroundColor: theme.modalBg, color: theme.textPrimary,
                    border: `1px solid ${theme.border}`, borderRadius: '16px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)', padding: '16px', zIndex: 1600
                  }}>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: '#ff9500', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${theme.border}`, paddingBottom: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>{icons.bell} 課堂與訂場提醒</span>
                      <span style={{ fontSize: '12px', color: theme.textMuted }}>{realTodayStr}</span>
                    </div>

                    <div style={{ fontSize: '14px', color: theme.textPrimary, marginBottom: '12px' }}>
                      <div style={{ fontWeight: '700', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {icons.location} 明天上課通知 ({tomorrowStr})：
                      </div>
                      {tomorrowLessons.length === 0 ? (
                        <div style={{ color: theme.textMuted, fontSize: '12px', paddingLeft: '4px' }}>明天沒有排課</div>
                      ) : (
                        tomorrowLessons.map(item => {
                          const studentsList = item.enrolledStudents || [];
                          return (
                            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', padding: '6px 8px', backgroundColor: theme.cardBg, borderRadius: '8px', border: `1px solid ${theme.border}` }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700' }}>
                                {icons.shuttlecock} {item.courseName} ({item.startTime})
                              </span>
                              <button
                                onClick={() => {
                                  if (studentsList.length === 0) { alert('該課堂尚未有學員'); return; }
                                  const firstSt = studentsList[0];
                                  const match = students.find(s => s.name === firstSt.name);
                                  openWhatsApp(match ? match.phone : '');
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 8px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                                {icons.whatsapp} WhatsApp
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div style={{ fontSize: '14px', color: theme.textPrimary }}>
                      <div style={{ fontWeight: '700', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {icons.calendar} 7 天後課堂 / Book場 ({day7Str})：
                      </div>
                      {day7Lessons.length === 0 ? (
                        <div style={{ color: theme.textMuted, fontSize: '12px', paddingLeft: '4px' }}>7天後 ({day7Str}) 無安排課堂</div>
                      ) : (
                        day7Lessons.map(item => {
                          const studentsList = item.enrolledStudents || [];
                          return (
                            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', padding: '6px 8px', backgroundColor: theme.cardBg, borderRadius: '8px', border: `1px solid ${theme.border}` }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700' }}>
                                {icons.shuttlecock} {item.courseName} ({item.startTime})
                              </span>
                              <button
                                onClick={() => {
                                  if (studentsList.length === 0) { alert('該課堂尚未有學員'); return; }
                                  const firstSt = studentsList[0];
                                  const match = students.find(s => s.name === firstSt.name);
                                  openWhatsApp(match ? match.phone : '');
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 8px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                                {icons.whatsapp} WhatsApp
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px',
                  backgroundColor: theme.cardBg, color: theme.textPrimary, border: `1px solid ${theme.border}`,
                  borderRadius: '50%', cursor: 'pointer', boxShadow: theme.shadow
                }}
                title={isDarkMode ? '切換為淺色模式' : '切換為深色模式'}>
                {isDarkMode ? icons.sun : icons.moon}
              </button>
            </div>
          </header>

          <div key={activeTab} className="apple-fade-in">
            {activeTab === 'schedule' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                    <span style={{ fontSize: '20px', fontWeight: '700', color: theme.textPrimary, textTransform: 'uppercase', letterSpacing: '-0.3px' }}>
                      {(() => {
                        const [, m] = scheduleMonth.split('-');
                        const monthNames = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                        return monthNames[Number(m)] || m;
                      })()}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: theme.textSecondary }}>
                      {scheduleMonth.split('-')[0]}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={handleGoToday}
                      style={{
                        height: '28px', padding: '0 12px',
                        backgroundColor: isDarkMode ? '#2c2c2e' : '#e3e3e8',
                        color: '#0071e3', border: 'none', borderRadius: '12px',
                        fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}
                      title="回到今天">
                      今
                    </button>

                    <div style={{
                      backgroundColor: isDarkMode ? '#2c2c2e' : '#e3e3e8',
                      borderRadius: '12px', padding: '2px', display: 'flex', position: 'relative', width: '110px', height: '28px', boxSizing: 'border-box'
                    }}>
                      <div style={{
                        position: 'absolute', top: '2px', bottom: '2px',
                        left: calendarViewMode === 'week' ? '2px' : 'calc(50% + 1px)',
                        width: 'calc(50% - 3px)',
                        backgroundColor: theme.cardBg, borderRadius: '12px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                        transition: 'left 0.25s cubic-bezier(0.25, 1, 0.5, 1)'
                      }} />
                      <button
                        onClick={() => switchView('week')}
                        style={{ flex: 1, border: 'none', background: 'transparent', color: calendarViewMode === 'week' ? theme.textPrimary : theme.textSecondary, fontSize: '12px', fontWeight: '700', padding: '0', cursor: 'pointer', zIndex: 1, textAlign: 'center' }}>
                        周
                      </button>
                      <button
                        onClick={() => switchView('month')}
                        style={{ flex: 1, border: 'none', background: 'transparent', color: calendarViewMode === 'month' ? theme.textPrimary : theme.textSecondary, fontSize: '12px', fontWeight: '700', padding: '0', cursor: 'pointer', zIndex: 1, textAlign: 'center' }}>
                        月
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  {calendarViewMode === 'week' ? renderWeek() : renderMonth()}
                </div>

                {renderTodo()}
              </div>
            )}

            {activeTab === 'revenue' && (
              <div>
                <div style={{ ...cardStyle, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  {revenueViewMode === 'month' ? (
                    <input
                      type="month"
                      value={revenueMonth}
                      onChange={e => setRevenueMonth(e.target.value)}
                      style={{ padding: '6px 10px', fontSize: '14px', borderRadius: '12px', border: `1px solid ${theme.inputBorder}`, backgroundColor: theme.inputBg, color: theme.inputText }}
                    />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: theme.textSecondary }}>選擇年度：</span>
                      <select
                        value={selectedYear}
                        onChange={e => setSelectedYear(e.target.value)}
                        style={{ padding: '6px 12px', fontSize: '14px', borderRadius: '12px', border: `1px solid ${theme.inputBorder}`, backgroundColor: theme.inputBg, color: theme.inputText, fontWeight: '700' }}>
                        {[2024, 2025, 2026, 2027, 2028].map(y => (
                          <option key={y} value={String(y)} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>{y} 年</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      backgroundColor: isDarkMode ? '#2c2c2e' : '#e3e3e8',
                      borderRadius: '12px', padding: '2px', display: 'flex', position: 'relative', width: '96px', height: '28px', boxSizing: 'border-box'
                    }}>
                      <div style={{
                        position: 'absolute', top: '2px', bottom: '2px',
                        left: revenueViewMode === 'month' ? '2px' : 'calc(50% + 1px)',
                        width: 'calc(50% - 3px)',
                        backgroundColor: theme.cardBg, borderRadius: '12px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                        transition: 'left 0.25s cubic-bezier(0.25, 1, 0.5, 1)'
                      }} />
                      <button
                        onClick={() => setRevenueViewMode('month')}
                        style={{ flex: 1, border: 'none', background: 'transparent', color: revenueViewMode === 'month' ? theme.textPrimary : theme.textSecondary, fontSize: '12px', fontWeight: '700', padding: '0', cursor: 'pointer', zIndex: 1, textAlign: 'center' }}>
                        月
                      </button>
                      <button
                        onClick={() => setRevenueViewMode('year')}
                        style={{ flex: 1, border: 'none', background: 'transparent', color: revenueViewMode === 'year' ? theme.textPrimary : theme.textSecondary, fontSize: '12px', fontWeight: '700', padding: '0', cursor: 'pointer', zIndex: 1, textAlign: 'center' }}>
                        年
                      </button>
                    </div>

                    <button
                      onClick={() => setShowAmount(!showAmount)}
                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 10px', backgroundColor: showAmount ? theme.inputBg : '#0071e3', color: showAmount ? theme.textPrimary : '#fff', border: 'none', borderRadius: '12px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', height: '28px' }}
                      title={showAmount ? '隱藏金額' : '顯示金額'}>
                      {showAmount ? icons.eyeOff : icons.eye}
                    </button>
                  </div>
                </div>

                {revenueViewMode === 'month' && (
                  <div>
                    <div style={{ ...cardStyle, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', textAlign: 'center', padding: '14px' }}>
                      <div style={{ backgroundColor: isDarkMode ? '#1b3320' : '#f2f9f4', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#34c759', marginBottom: '4px', fontWeight: '700' }}>預計收入 (全月已排課)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#34c759' }}>{formatAmount(estimatedIncome)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#1a2936' : '#f0f6ff', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#0071e3', marginBottom: '4px', fontWeight: '700' }}>實收收入 (已上堂已繳費)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#0071e3' }}>{formatAmount(totalIncome)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#3a1c1c' : '#fff5f5', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#ff3b30', marginBottom: '4px', fontWeight: '700' }}>總支出 (場地)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#ff3b30' }}>{formatAmount(totalExpense)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#1a2936' : '#f0f6ff', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#0071e3', marginBottom: '4px', fontWeight: '700' }}>純利潤 (實收 - 支出)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: netProfit >= 0 ? '#34c759' : '#ff3b30' }}>{formatAmount(netProfit)}</div>
                      </div>
                    </div>

                    <div style={{ ...cardStyle, padding: '12px 14px', marginBottom: '14px' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: theme.textSecondary, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {icons.money} 本月收款途徑對帳小計：
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center' }}>
                        {['FPS', 'PayMe', '現金', '銀行轉帳'].map(m => (
                          <div key={m} style={{ backgroundColor: theme.inputBg, padding: '6px 4px', borderRadius: '12px' }}>
                            <div style={{ fontSize: '12px', color: theme.textMuted }}>{m}</div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: theme.textPrimary, marginTop: '2px' }}>
                              {formatAmount(paymentMethodStats[m] || 0)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ marginBottom: '10px', fontWeight: '700', fontSize: '14px', color: theme.textSecondary, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>支出明細 (按場地墊支人)：</span>
                      <span style={{ fontSize: '12px', color: theme.textMuted, fontWeight: 'normal', display: 'flex', alignItems: 'center', gap: '4px' }}>{icons.lightbulb} 點擊展開/折疊</span>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      {sortedPayerGroups.length === 0 ? (
                        <div style={{ ...cardStyle, color: theme.textMuted, fontSize: '14px', textAlign: 'center', padding: '20px' }}>本月份無場地費支出紀錄</div>
                      ) : (
                        sortedPayerGroups.map(group => {
                          const isPending = group.payerName === '待定';
                          const isExpanded = !!expandedPayers[group.payerName];

                          return (
                            <div key={group.payerName} style={{ ...cardStyle, padding: '0', overflow: 'hidden', borderLeft: isPending ? '5px solid #ff9500' : '5px solid #0071e3', marginBottom: '12px' }}>
                              <div
                                onClick={() => togglePayerExpand(group.payerName)}
                                style={{
                                  padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                  cursor: 'pointer',
                                  backgroundColor: isPending ? (isDarkMode ? '#3b2811' : '#fffcf0') : theme.cardBg,
                                  userSelect: 'none'
                                }}>
                                <div>
                                  <span style={{ fontWeight: '700', fontSize: '14px', color: isPending ? '#ff9500' : theme.textPrimary, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {icons.user} 墊支人：{group.payerName}
                                  </span>
                                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '2px' }}>
                                    共 {group.items.length} 筆場地預訂紀錄
                                  </div>
                                </div>

                                <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '14px', fontWeight: '700', color: '#ff3b30' }}>
                                    {formatAmount(group.total)}
                                  </span>
                                  <span style={{ fontSize: '12px', color: theme.textMuted, transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                                    ▼
                                  </span>
                                </div>
                              </div>

                              {isExpanded && (
                                <div style={{ borderTop: `1px solid ${theme.border}`, backgroundColor: isDarkMode ? '#151515' : '#fafafc', padding: '12px' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left', color: theme.textPrimary }}>
                                    <thead>
                                      <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary, fontSize: '12px' }}>
                                        <th style={{ padding: '8px 6px' }}>日期</th>
                                        <th style={{ padding: '8px 6px' }}>時間</th>
                                        <th style={{ padding: '8px 6px' }}>場地 (課程)</th>
                                        <th style={{ padding: '8px 6px', textAlign: 'right' }}>價錢</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {group.items.map(item => (
                                        <tr
                                          key={item.id}
                                          onClick={() => setSelectedLessonModal(item)}
                                          style={{ borderBottom: `1px dashed ${theme.border}`, cursor: 'pointer' }}
                                          title="點擊編輯此課堂">
                                          <td style={{ padding: '8px 6px', color: theme.textPrimary }}>{(item.date || '').substring(5)}</td>
                                          <td style={{ padding: '8px 6px', color: theme.textSecondary }}>{item.startTime || item.time || ''}</td>
                                          <td style={{ padding: '8px 6px' }}>
                                            <strong style={{ color: '#0071e3' }}>{item.court || '體育館'}</strong>
                                            <div style={{ fontSize: '12px', color: theme.textMuted }}>{item.courseName}</div>
                                          </td>
                                          <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: '700', color: '#ff3b30' }}>
                                            {formatAmount(item.courtFee)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '700', fontSize: '14px', color: theme.textSecondary }}>收入明細：</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[
                          { id: 'all', label: '全部' },
                          { id: 'unpaid', label: '未齊' },
                          { id: 'paid', label: '已齊' }
                        ].map(f => (
                          <button
                            key={f.id}
                            onClick={() => setRevenueStatusFilter(f.id)}
                            style={{
                              border: 'none', padding: '4px 8px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                              backgroundColor: revenueStatusFilter === f.id ? '#0071e3' : theme.inputBg,
                              color: revenueStatusFilter === f.id ? '#fff' : theme.textSecondary
                            }}>
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ ...cardStyle, padding: '0', overflow: 'hidden', marginBottom: '14px' }}>
                      {(() => {
                        const filteredLessons = monthlySchedule.filter(item => {
                          const totalExpected = calculateTotalFee(item);
                          const totalReceived = getLessonReceivedIncome(item);
                          const isFullyPaid = totalExpected > 0 && totalReceived >= totalExpected;
                          if (revenueStatusFilter === 'paid') return isFullyPaid;
                          if (revenueStatusFilter === 'unpaid') return !isFullyPaid;
                          return true;
                        });

                        if (filteredLessons.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', color: theme.textMuted, padding: '24px', fontSize: '14px' }}>
                              沒有符合條件的課堂收費紀錄
                            </div>
                          );
                        }

                        return (
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', color: theme.textPrimary, tableLayout: 'fixed' }}>
                              <thead>
                                <tr style={{ backgroundColor: theme.tableHeader, borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary, fontSize: '12px' }}>
                                  <th style={{ padding: '10px 6px', width: '22%' }}>日期 / 時間</th>
                                  <th style={{ padding: '10px 6px', width: '28%' }}>課程</th>
                                  <th style={{ padding: '10px 6px', width: '32%' }}>學員及收款狀態</th>
                                  <th style={{ padding: '10px 8px', width: '18%', textAlign: 'right' }}>金額</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredLessons.map(item => {
                                  const totalFee = calculateTotalFee(item);
                                  const studentsList = item.enrolledStudents || [];

                                  return (
                                    <tr
                                      key={item.id}
                                      onClick={() => setSelectedLessonModal(item)}
                                      style={{ borderBottom: `1px solid ${theme.border}`, cursor: 'pointer', userSelect: 'none' }}
                                      title="點擊查看詳情">
                                      <td style={{ padding: '10px 6px', verticalAlign: 'middle', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        <div style={{ fontWeight: '700', color: theme.textPrimary }}>{(item.date || '').substring(5)}</div>
                                        <div style={{ fontSize: '12px', color: theme.textMuted }}>{item.startTime || item.time || ''}</div>
                                      </td>
                                      <td style={{ padding: '10px 6px', verticalAlign: 'middle', minWidth: '96px', overflow: 'hidden' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '700', color: theme.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                          {item.courseName}
                                        </div>
                                        {item.court && (
                                          <div style={{ fontSize: '12px', color: theme.textMuted, marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.court}>
                                            {item.court}
                                          </div>
                                        )}
                                      </td>
                                      <td style={{ padding: '10px 6px', verticalAlign: 'middle' }}>
                                        {studentsList.length > 0 ? (
                                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            {studentsList.map((st, sIdx) => (
                                              <span key={sIdx} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', backgroundColor: theme.inputBg, padding: '2px 5px', borderRadius: '8px', fontSize: '12px' }}>
                                                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: st.isPaid ? '#34c759' : '#ff3b30', flexShrink: 0 }}></span>
                                                <span style={{ color: theme.textPrimary, fontWeight: '700', whiteSpace: 'nowrap' }}>{st.name}</span>
                                                <span style={{ color: theme.textMuted, fontSize: '12px', whiteSpace: 'nowrap' }}>({st.payMethod || 'FPS'})</span>
                                              </span>
                                            ))}
                                          </div>
                                        ) : (
                                          <span style={{ color: theme.textMuted, fontSize: '12px' }}>尚無學員</span>
                                        )}
                                      </td>
                                      <td style={{ padding: '10px 8px', textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <div style={{ fontWeight: '700', fontSize: '14px', color: '#34c759' }}>
                                          {formatAmount(totalFee)}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        );
                      })()}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                      <button
                        onClick={handleCopyWhatsAppSummary}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                        {icons.whatsapp} WhatsApp 摘要
                      </button>
                      <button
                        onClick={handleExportCSVReport}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: theme.inputBg, color: theme.textPrimary, border: `1px solid ${theme.border}`, borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                        {icons.fileText} 匯出 CSV 報表
                      </button>
                    </div>
                  </div>
                )}

                {revenueViewMode === 'year' && yearlyStats && (
                  <div className="apple-fade-in">
                    <div style={{ ...cardStyle, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', textAlign: 'center', padding: '14px' }}>
                      <div style={{ backgroundColor: isDarkMode ? '#1b3320' : '#f2f9f4', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#34c759', marginBottom: '4px', fontWeight: '700' }}>全年預計總收入</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#34c759' }}>{formatAmount(yearlyExpectedIncome)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#1a2936' : '#f0f6ff', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#0071e3', marginBottom: '4px', fontWeight: '700' }}>全年實收總收入</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#0071e3' }}>{formatAmount(yearlyTotalIncome)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#3a1c1c' : '#fff5f5', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#ff3b30', marginBottom: '4px', fontWeight: '700' }}>全年場地總支出</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#ff3b30' }}>{formatAmount(yearlyTotalExpense)}</div>
                      </div>
                      <div style={{ backgroundColor: isDarkMode ? '#1a2936' : '#f0f6ff', padding: '12px', borderRadius: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#0071e3', marginBottom: '4px', fontWeight: '700' }}>全年純利潤 (實收 - 支出)</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: yearlyNetProfit >= 0 ? '#34c759' : '#ff3b30' }}>{formatAmount(yearlyNetProfit)}</div>
                      </div>
                    </div>

                    <div style={{ marginBottom: '10px', fontWeight: '700', fontSize: '14px', color: theme.textSecondary, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{selectedYear} 年各月份收支一覽：</span>
                      <span style={{ fontSize: '12px', color: theme.textMuted }}>{icons.lightbulb} 點擊月份直接跳轉</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                      {monthlyBreakdown.map(m => (
                        <div
                          key={m.monthStr}
                          onClick={() => {
                            setRevenueMonth(m.monthStr);
                            setRevenueViewMode('month');
                          }}
                          style={{
                            ...cardStyle,
                            padding: '12px 14px', marginBottom: '0',
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            cursor: 'pointer', userSelect: 'none',
                            borderLeft: m.monthStr === getMonthString(realTodayStr) ? '5px solid #0071e3' : `1px solid ${theme.border}`
                          }}>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: theme.textPrimary, display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {m.monthNum} 月
                              {m.monthStr === getMonthString(realTodayStr) && (
                                <span style={{ fontSize: '12px', backgroundColor: '#0071e3', color: '#fff', padding: '1px 5px', borderRadius: '8px' }}>本月</span>
                              )}
                            </div>
                            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '2px' }}>
                              共 {m.lessonsCount} 堂課
                            </div>
                          </div>

                          <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div>
                              <div style={{ fontSize: '14px', fontWeight: '700', color: '#34c759' }}>
                                實收 {formatAmount(m.totalIncome)}
                              </div>
                              <div style={{ fontSize: '12px', color: '#ff3b30' }}>
                                支出 {formatAmount(m.totalExpense)}
                              </div>
                            </div>
                            <div style={{ minWidth: '60px', textAlign: 'right' }}>
                              <div style={{ fontSize: '14px', fontWeight: '700', color: m.net >= 0 ? '#0071e3' : '#ff3b30' }}>
                                {formatAmount(m.net)}
                              </div>
                              <div style={{ fontSize: '12px', color: theme.textMuted }}>純利</div>
                            </div>
                            <span style={{ color: theme.textMuted, fontSize: '14px' }}>❯</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'students' && (
              <div>
                {activeStudentDetail ? (
                  <div className="student-detail-enter">
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px', position: 'relative' }}>
                      <button
                        onClick={() => {
                          setActiveStudentDetail(null);
                          setIsEditingDetail(false);
                        }}
                        style={{ background: 'none', border: 'none', color: '#0071e3', fontSize: '14px', fontWeight: '700', cursor: 'pointer', padding: '8px 0', display: 'flex', alignItems: 'center', zIndex: 2 }}>
                        ❮ 返回
                      </button>
                      <h2 style={{ position: 'absolute', width: '100%', textAlign: 'center', margin: 0, fontSize: '16px', fontWeight: '700', color: theme.textPrimary, pointerEvents: 'none' }}>
                        學員檔案
                      </h2>
                    </div>

                    {!isEditingDetail ? (
                      <div style={{ ...cardStyle, marginBottom: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {icons.user} {activeStudentDetail.name}
                              {!activeStudentDetail.isActive && (
                                <span style={{ fontSize: '12px', backgroundColor: isDarkMode ? '#2c2c2e' : '#f2f2f7', color: isDarkMode ? '#aeaeb2' : '#86868b', padding: '3px 8px', borderRadius: '8px', fontWeight: '700' }}>已停課</span>
                              )}
                            </h3>
                            <span style={{ backgroundColor: theme.inputBg, padding: '3px 8px', borderRadius: '8px', fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>
                              {activeStudentDetail.level || '新手'}
                            </span>
                          </div>
                          <button
                            onClick={() => openWhatsApp(activeStudentDetail.phone)}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                            {icons.whatsapp} 聯絡
                          </button>
                        </div>

                        <div style={{ marginTop: '16px', fontSize: '14px', lineHeight: '1.8' }}>
                          <div><strong>電話：</strong>{activeStudentDetail.phone || '未提供'}</div>
                          <div>
                            <strong>總上課數：</strong>
                            <span style={{ color: '#34c759', fontWeight: '700', marginLeft: '4px' }}>
                              {getStudentCompletedLessonCount(activeStudentDetail.name)} 堂
                            </span>
                          </div>
                          <div style={{ marginTop: '8px', backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', color: theme.textSecondary, fontSize: '14px' }}>
                            <strong>備註：</strong><br />{activeStudentDetail.notes || '無備註'}
                          </div>
                        </div>

                        <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => {
                              setStudentForm({ ...activeStudentDetail });
                              setIsEditingDetail(true);
                            }}
                            style={{ flex: 1, padding: '10px', backgroundColor: theme.inputBg, color: theme.textPrimary, border: `1px solid ${theme.border}`, borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            {icons.edit} 修改資料
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(activeStudentDetail.id, activeStudentDetail.name)}
                            style={{ flex: 1, padding: '10px', backgroundColor: '#ff3b30', color: '#fff', border: `1px solid #ff3b30`, borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            {icons.trash} 刪除學員
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ ...cardStyle, marginBottom: '16px' }}>
                        <form onSubmit={handleInlineSaveStudent} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: '700' }}>修改學員資料</h3>
                          
                          <div>
                            <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>姓名</label>
                            <input placeholder="學員姓名" value={studentForm.name} onChange={e => setStudentForm({ ...studentForm, name: e.target.value })} required style={{ ...inputStyle, marginTop: '4px' }} />
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>電話</label>
                              <input placeholder="電話" value={studentForm.phone} onChange={e => setStudentForm({ ...studentForm, phone: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>程度</label>
                              <select value={studentForm.level} onChange={e => setStudentForm({ ...studentForm, level: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }}>
                                <option value="新手" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>新手</option>
                                <option value="近初" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>近初</option>
                                <option value="初級" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>初級</option>
                                <option value="初中" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>初中</option>
                                <option value="中級" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>中級</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>備註</label>
                            <textarea placeholder="備註" value={studentForm.notes} onChange={e => setStudentForm({ ...studentForm, notes: e.target.value })} style={{ ...inputStyle, height: '80px', marginTop: '4px' }} />
                          </div>

                          <div
                            onClick={() => setStudentForm({ ...studentForm, isActive: !studentForm.isActive })}
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', cursor: 'pointer', userSelect: 'none' }}>
                            <span style={{ fontSize: '14px', color: theme.textSecondary, fontWeight: '700' }}>
                              標記為「不再上課 / 已停課」
                            </span>
                            <IOSToggle
                              checked={!studentForm.isActive}
                              onChange={(val) => setStudentForm({ ...studentForm, isActive: !val })}
                              isDarkMode={isDarkMode}
                            />
                          </div>

                          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                            <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#34c759', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                              保存修改
                            </button>
                            <button type="button" onClick={() => setIsEditingDetail(false)} style={{ padding: '12px 20px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                              取消
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', margin: 0, color: theme.textPrimary }}>歷史上堂紀錄</h3>
                      <span style={{ fontSize: '12px', color: theme.textMuted }}>{icons.lightbulb} 點擊課堂即可修改</span>
                    </div>

                    <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                      {(() => {
                        const studentLessons = schedule
                          .filter(l => (l.enrolledStudents || []).some(st => st.name === activeStudentDetail.name))
                          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0) || timeToMinutes(b.startTime || b.time) - timeToMinutes(a.startTime || a.time));

                        if (studentLessons.length === 0) {
                          return <div style={{ textAlign: 'center', color: theme.textMuted, padding: '24px', fontSize: '14px' }}>尚無上課紀錄</div>;
                        }

                        return (
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', color: theme.textPrimary }}>
                              <thead>
                                <tr style={{ backgroundColor: theme.tableHeader, borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary, fontSize: '12px' }}>
                                  <th style={{ padding: '10px 8px' }}>日期 / 時間</th>
                                  <th style={{ padding: '10px 8px' }}>課程 / 地點</th>
                                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>付款狀態</th>
                                </tr>
                              </thead>
                              <tbody>
                                {studentLessons.map(lesson => {
                                  const stData = (lesson.enrolledStudents || []).find(st => st.name === activeStudentDetail.name);
                                  const isPaid = stData && stData.isPaid;
                                  return (
                                    <tr
                                      key={lesson.id}
                                      onClick={() => setSelectedLessonModal(lesson)}
                                      style={{ borderBottom: `1px solid ${theme.border}`, cursor: 'pointer' }}>
                                      <td style={{ padding: '10px 8px', verticalAlign: 'top' }}>
                                        <div style={{ fontWeight: '700' }}>{(lesson.date || '').substring(5)}</div>
                                        <div style={{ fontSize: '12px', color: theme.textMuted }}>{lesson.startTime || lesson.time || ''}</div>
                                      </td>
                                      <td style={{ padding: '10px 8px', verticalAlign: 'top' }}>
                                        <div style={{ fontWeight: '700', color: '#0071e3' }}>{lesson.courseName}</div>
                                        <div style={{ fontSize: '12px', color: theme.textMuted }}>{lesson.court}</div>
                                      </td>
                                      <td style={{ padding: '10px 8px', textAlign: 'right', verticalAlign: 'top' }}>
                                        <span style={{
                                          fontSize: '12px', fontWeight: '700', padding: '3px 8px', borderRadius: '8px', display: 'inline-block',
                                          backgroundColor: isPaid ? (isDarkMode ? '#1b3320' : '#eaf8ec') : (isDarkMode ? '#3b2511' : '#fef3e5'),
                                          color: isPaid ? '#34c759' : '#ff9500'
                                        }}>
                                          {isPaid ? '已付' : '欠款'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="student-list-enter">
                    <button
                      onClick={() => {
                        setStudentForm({ id: null, name: '', phone: '', level: '新手', notes: '', isActive: true });
                        setShowAddStudentModal(true);
                      }}
                      style={{ width: '100%', padding: '14px', backgroundColor: '#34c759', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', marginBottom: '14px', boxShadow: '0 4px 16px rgba(52, 199, 89, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      {icons.plus} 新增學員
                    </button>

                    <div style={{ position: 'relative', marginBottom: '14px' }}>
                      <span style={{ position: 'absolute', left: '12px', top: '12px', color: theme.textMuted }}>{icons.search}</span>
                      <input
                        placeholder="搜尋學員姓名..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ ...inputStyle, paddingLeft: '36px', paddingRight: '14px' }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {[
                          { id: 'all', label: '全部' },
                          { id: 'active', label: '活躍中' },
                          { id: 'no_schedule', label: '沒排課' },
                          { id: 'inactive', label: '已停課' }
                        ].map(f => (
                          <button
                            key={f.id}
                            onClick={() => setStudentStatusFilter(f.id)}
                            style={{
                              border: 'none', padding: '6px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                              backgroundColor: studentStatusFilter === f.id ? (f.id === 'no_schedule' ? '#ff3b30' : '#0071e3') : theme.inputBg,
                              color: studentStatusFilter === f.id ? '#fff' : theme.textSecondary
                            }}>
                            {f.label}
                          </button>
                        ))}
                      </div>
                      
                      <select
                        value={studentSort}
                        onChange={(e) => setStudentSort(e.target.value)}
                        style={{ padding: '6px 12px', fontSize: '14px', borderRadius: '12px', border: `1px solid ${theme.inputBorder}`, backgroundColor: theme.inputBg, color: theme.inputText, fontWeight: '700', outline: 'none' }}
                      >
                        <option value="name" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按名稱排序</option>
                        <option value="unpaid_first" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>欠款學員優先</option>
                        <option value="last_date_desc" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>最近上課優先</option>
                        <option value="classes_desc" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>總堂數最多優先</option>
                      </select>
                    </div>

                    <div style={{ fontSize: '14px', color: theme.textMuted, marginBottom: '10px', paddingLeft: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {icons.lightbulb} 按一下卡片即可進入學員檔案詳情
                    </div>

                    {(() => {
                      let enrichedStudents = students.map(s => {
                        const studentLessons = schedule
                          .filter(l => (l.enrolledStudents || []).some(st => st.name === s.name))
                          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0) || timeToMinutes(b.startTime || b.time) - timeToMinutes(a.startTime || a.time));

                        const pastLessons = studentLessons.filter(l => (l.date || '') <= realTodayStr);
                        const hasUpcomingLesson = studentLessons.some(l => (l.date || '') > realTodayStr);
                        const count = pastLessons.length;
                        const lastLesson = pastLessons.length > 0 ? pastLessons[0] : null;
                        const lastLessonDate = lastLesson ? (lastLesson.date || null) : null;
                        const daysSinceLast = lastLessonDate ? getDaysDiff(realTodayStr, lastLessonDate) : null;
                        const isUnscheduled = s.isActive && !hasUpcomingLesson && (daysSinceLast === null || daysSinceLast >= 7);

                        let hasUnpaid = false;
                        for (let l of pastLessons) {
                          const stData = (l.enrolledStudents || []).find(x => x.name === s.name);
                          if (stData && !stData.isPaid) { hasUnpaid = true; break; }
                        }
                        return { ...s, count, lastLessonDate: lastLessonDate || '無紀錄', daysSinceLast, hasUpcomingLesson, isUnscheduled, hasUnpaid };
                      });

                      enrichedStudents = enrichedStudents.filter(s => {
                        const matchSearch = s.name.includes(searchQuery);
                        const matchStatus = 
                          studentStatusFilter === 'all' ? true :
                          studentStatusFilter === 'active' ? s.isActive :
                          studentStatusFilter === 'no_schedule' ? s.isUnscheduled :
                          !s.isActive;
                        return matchSearch && matchStatus;
                      });

                      enrichedStudents.sort((a, b) => {
                        // 1. 已停課統一排到最後
                        if (a.isActive && !b.isActive) return -1;
                        if (!a.isActive && b.isActive) return 1;

                        // 2. 依使用者選擇的方式排序
                        if (studentSort === 'name') {
                          return a.name.localeCompare(b.name, 'zh-HK');
                        } else if (studentSort === 'unpaid_first') {
                          if (a.hasUnpaid && !b.hasUnpaid) return -1;
                          if (!a.hasUnpaid && b.hasUnpaid) return 1;
                          return a.name.localeCompare(b.name, 'zh-HK');
                        } else if (studentSort === 'last_date_desc') {
                          if (a.lastLessonDate === '無紀錄' && b.lastLessonDate !== '無紀錄') return 1;
                          if (a.lastLessonDate !== '無紀錄' && b.lastLessonDate === '無紀錄') return -1;
                          if (a.lastLessonDate === '無紀錄' && b.lastLessonDate === '無紀錄') return 0;
                          return new Date(b.lastLessonDate) - new Date(a.lastLessonDate);
                        } else if (studentSort === 'classes_desc') {
                          return b.count - a.count;
                        }
                        return 0;
                      });

                      if (enrichedStudents.length === 0) {
                        return <div style={{ textAlign: 'center', padding: '30px', color: theme.textMuted, fontSize: '14px' }}>沒有符合條件的學員</div>;
                      }

                      return enrichedStudents.map(s => {
                        const daysLabel = s.daysSinceLast === null
                          ? '尚無紀錄'
                          : s.daysSinceLast === 0
                            ? '今日上課'
                            : `距上堂 ${s.daysSinceLast} 天`;

                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              setActiveStudentDetail(s);
                              setIsEditingDetail(false);
                            }}
                            style={{
                              ...cardStyle,
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              cursor: 'pointer', userSelect: 'none', marginBottom: '12px', padding: '16px',
                              opacity: s.isActive ? 1 : 0.6,
                              borderLeft: !s.isActive
                                ? '5px solid #8e8e93'
                                : (s.hasUnpaid
                                  ? '5px solid #ff9500'
                                  : (s.isUnscheduled ? '5px solid #ff3b30' : `1px solid ${theme.border}`))
                            }}>
                            <div>
                              <strong style={{ fontSize: '16px', color: theme.textPrimary, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {icons.user} {s.name}
                              </strong>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                                <span style={{ fontSize: '12px', color: theme.textSecondary, backgroundColor: theme.inputBg, padding: '3px 8px', borderRadius: '8px' }}>
                                  {s.level || '新手'}
                                </span>
                                <span style={{ fontSize: '12px', color: '#34c759', backgroundColor: isDarkMode ? '#1b3320' : '#eaf8ec', padding: '3px 8px', borderRadius: '8px', fontWeight: '700' }}>
                                  已上: {s.count} 堂
                                </span>
                                <span style={{ fontSize: '12px', color: theme.textSecondary, backgroundColor: theme.inputBg, padding: '3px 8px', borderRadius: '8px' }}>
                                  {daysLabel}
                                </span>

                                {!s.isActive && (
                                  <span style={{ fontSize: '12px', color: isDarkMode ? '#aeaeb2' : '#86868b', backgroundColor: isDarkMode ? '#2c2c2e' : '#f2f2f7', padding: '3px 8px', borderRadius: '8px', fontWeight: '700' }}>
                                    已停課
                                  </span>
                                )}
                                {s.isUnscheduled && (
                                  <span style={{ fontSize: '12px', color: '#ff3b30', backgroundColor: isDarkMode ? '#3a1c1c' : '#fff0f0', padding: '3px 8px', borderRadius: '8px', fontWeight: '700' }}>
                                    沒排課
                                  </span>
                                )}
                                {s.hasUnpaid && (
                                  <span style={{ fontSize: '12px', color: '#ff9500', backgroundColor: isDarkMode ? '#3b2511' : '#fef3e5', padding: '3px 8px', borderRadius: '8px', fontWeight: '700' }}>
                                    有欠款
                                  </span>
                                )}
                              </div>
                            </div>
                            <span style={{ fontSize: '16px', color: theme.textMuted, paddingLeft: '8px' }}>❯</span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div>
                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>場地費墊支人名單管理</h3>
                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {icons.lightbulb} 管理場地費代墊人員與預設選項
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                    {courtPayers.map(payer => (
                      <div key={payer} style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: payer === '待定' ? (isDarkMode ? '#3b2811' : '#fff8e1') : theme.inputBg, color: payer === '待定' ? '#ff9500' : theme.textPrimary, padding: '6px 12px', borderRadius: '16px', fontSize: '14px', fontWeight: '700' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{icons.user} {payer}</span>
                        {payer !== '待定' && (
                          <button onClick={() => handleDeleteCourtPayer(payer)} style={{ border: 'none', background: 'transparent', color: '#ff3b30', fontSize: '14px', cursor: 'pointer', padding: '0 2px' }}>{icons.xCircle}</button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      placeholder="輸入新墊支人姓名..."
                      value={newPayerInput}
                      onChange={e => setNewPayerInput(e.target.value)}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                    <button
                      onClick={handleAddCourtPayer}
                      style={{ padding: '0 16px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      新增
                    </button>
                  </div>
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700' }}>預設課程名稱與費用設定</h3>
                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {icons.lightbulb} 設定常用課程類型與預設收費標準
                  </div>

                  {courseTypes.map(c => (
                    <div key={c.id} style={{ padding: '12px 0', borderBottom: `1px solid ${theme.border}`, fontSize: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ fontSize: '14px' }}>{c.name}</strong> (上限 {c.maxCapacity} 人)
                        <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '2px' }}>
                          模式: {c.feeMode === 'per_person' ? '每人收費' : '整堂收費'} | 課堂費: HK${c.defaultCoachFee} | 場地費: HK${c.defaultCourtFee}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button onClick={() => {
                          setEditingCourseTypeId(c.id);
                          setCourseTypeForm({
                            name: c.name,
                            maxCapacity: c.maxCapacity,
                            feeMode: c.feeMode || 'per_person',
                            duration: '2小時',
                            defaultCoachFee: c.defaultCoachFee,
                            defaultCourtFee: c.defaultCourtFee
                          });
                        }} style={{ padding: '6px 12px', backgroundColor: theme.inputBg, color: theme.textPrimary, border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>編輯</button>
                        <button onClick={() => setCourseTypes(courseTypes.filter(ct => ct.id !== c.id))} style={{ padding: '6px 12px', backgroundColor: '#ff3b30', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>刪除</button>
                      </div>
                    </div>
                  ))}

                  <form onSubmit={handleSaveCourseType} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px', borderTop: `1px dashed ${theme.border}`, paddingTop: '12px' }}>
                    <div style={{ fontWeight: '700', fontSize: '14px' }}>
                      {editingCourseTypeId ? '修改預設課程：' : '新增預設課程：'}
                    </div>

                    <input placeholder="預設課程名稱 (例: 2-4人小班)" value={courseTypeForm.name} onChange={e => setCourseTypeForm({ ...courseTypeForm, name: e.target.value })} required style={inputStyle} />

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <div style={{ flex: 1.2, minWidth: 0 }}>
                        <label style={{ fontSize: '12px', color: theme.textSecondary }}>計費模式</label>
                        <select value={courseTypeForm.feeMode} onChange={e => setCourseTypeForm({ ...courseTypeForm, feeMode: e.target.value })} style={inputStyle}>
                          <option value="per_person" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按每人收費</option>
                          <option value="per_lesson" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按整堂收費</option>
                        </select>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <label style={{ fontSize: '12px', color: theme.textSecondary }}>人數上限</label>
                        <input type="number" min="1" placeholder="人數" value={courseTypeForm.maxCapacity} onChange={e => setCourseTypeForm({ ...courseTypeForm, maxCapacity: e.target.value })} required style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <label style={{ fontSize: '12px', color: theme.textSecondary }}>預設課堂費(HK$)</label>
                        <input type="number" placeholder="課堂費" value={courseTypeForm.defaultCoachFee} onChange={e => setCourseTypeForm({ ...courseTypeForm, defaultCoachFee: e.target.value })} required style={inputStyle} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <label style={{ fontSize: '12px', color: theme.textSecondary }}>預設場地費(HK$)</label>
                        <input type="number" placeholder="場地費" value={courseTypeForm.defaultCourtFee} onChange={e => setCourseTypeForm({ ...courseTypeForm, defaultCourtFee: e.target.value })} style={inputStyle} />
                      </div>
                    </div>

                    <button type="submit" style={{ padding: '12px', backgroundColor: '#34c759', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', marginTop: '4px' }}>
                      {editingCourseTypeId ? '保存修改' : '新增課程種類'}
                    </button>
                  </form>
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {icons.calendarPlus} iOS 日曆自動同步設定 (捷徑)
                  </h3>
                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {icons.lightbulb} 需先在 iPhone「捷徑」建立對應名稱的捷徑
                  </div>

                  <div
                    onClick={() => setAutoSyncIOS(!autoSyncIOS)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', marginBottom: '12px', cursor: 'pointer', userSelect: 'none' }}>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: theme.textPrimary }}>新增 / 修改 / 刪除時自動同步日曆</span>
                    <IOSToggle
                      checked={autoSyncIOS}
                      onChange={(val) => setAutoSyncIOS(val)}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>iOS 捷徑名稱</label>
                    <input
                      value={iosShortcutName}
                      onChange={e => setIosShortcutName(e.target.value)}
                      placeholder="TH排課"
                      style={{ ...inputStyle, marginTop: '4px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => {
                        syncToIOSShortcut({
                          id: 'TEST_SYNC',
                          courseName: '測試同步課堂',
                          maxCapacity: 4,
                          feeMode: 'per_person',
                          coachFee: 200,
                          courtFee: 200,
                          date: realTodayStr,
                          startTime: '19:00',
                          endTime: '20:00',
                          court: '測試體育館',
                          enrolledStudents: [{ name: '測試學員', isPaid: false }]
                        }, true, 'save');
                      }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '11px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      {icons.calendarPlus} 測試新增/更新
                    </button>
                    <button
                      onClick={() => {
                        syncToIOSShortcut({
                          id: 'TEST_SYNC',
                          courseName: '測試同步課堂',
                          date: realTodayStr,
                          startTime: '19:00',
                          endTime: '20:00'
                        }, false, 'delete');
                      }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '11px', backgroundColor: '#ff3b30', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      {icons.trash} 測試刪除
                    </button>
                  </div>
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700' }}>☁️ 雲端同步 (Firebase)</h3>
                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '10px' }}>
                    {cloudUser ? ('已登入：' + cloudUser.email) : '登入後，課表、學員、課程種類會自動同步上雲，換手機登入返就拎得返。'}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: theme.textPrimary, marginBottom: '12px' }}>
                    狀態：{cloudStatus}
                  </div>
                  {cloudUser ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={uploadToCloud} style={{ flex: 1, padding: '12px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>立即同步</button>
                      <button onClick={handleCloudLogout} style={{ flex: 1, padding: '12px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>登出</button>
                    </div>
                  ) : (
                    <button onClick={handleCloudLogin} style={{ width: '100%', padding: '12px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>用 Google 登入開啟雲端同步</button>
                  )}
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700' }}>資料備份與還原</h3>
                  <div style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {icons.lightbulb} 匯出或匯入 JSON 備份檔案
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button onClick={exportBackupData} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      {icons.download} 下載備份資料 (.json)
                    </button>
                    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: '#ff9500', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', textAlign: 'center', cursor: 'pointer' }}>
                      {icons.upload} 還原 / 匯入備份資料
                      <input type="file" accept=".json" onChange={importBackupData} style={{ display: 'none' }} />
                    </label>
                  </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '20px', color: theme.textMuted, fontSize: '12px' }}>
                  當前版本：{APP_VERSION} | 最後更新：{LAST_UPDATED}
                </div>
              </div>
            )}
          </div>

          {showAddStudentModal && (
            <div role="dialog" aria-modal="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '16px' }}>
              <div style={{ backgroundColor: theme.modalBg, color: theme.textPrimary, padding: '24px', borderRadius: '28px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${theme.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>新增學員</h3>
                  <button onClick={() => setShowAddStudentModal(false)} style={closeButtonStyle} aria-label="關閉">{icons.close}</button>
                </div>

                <form onSubmit={handleSaveStudent} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>姓名</label>
                    <input placeholder="輸入學員姓名" value={studentForm.name} onChange={e => setStudentForm({ ...studentForm, name: e.target.value })} required style={{ ...inputStyle, marginTop: '4px' }} />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>電話</label>
                      <input placeholder="例: 91234567" value={studentForm.phone} onChange={e => setStudentForm({ ...studentForm, phone: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>程度</label>
                      <select value={studentForm.level} onChange={e => setStudentForm({ ...studentForm, level: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }}>
                        <option value="新手" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>新手</option>
                        <option value="近初" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>近初</option>
                        <option value="初級" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>初級</option>
                        <option value="初中" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>初中</option>
                        <option value="中級" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>中級</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>備註</label>
                    <textarea
                      placeholder="備註..."
                      value={studentForm.notes}
                      onChange={e => setStudentForm({ ...studentForm, notes: e.target.value })}
                      style={{ ...inputStyle, height: '80px', marginTop: '4px' }}
                    />
                  </div>

                  <div
                    onClick={() => setStudentForm({ ...studentForm, isActive: !studentForm.isActive })}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', cursor: 'pointer', userSelect: 'none' }}>
                    <span style={{ fontSize: '14px', color: theme.textSecondary, fontWeight: '700' }}>
                      標記為「不再上課 / 已停課」
                    </span>
                    <IOSToggle
                      checked={!studentForm.isActive}
                      onChange={(val) => setStudentForm({ ...studentForm, isActive: !val })}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                    <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      確認新增
                    </button>
                    <button type="button" onClick={() => setShowAddStudentModal(false)} style={{ padding: '12px 20px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      取消
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showAddModal && (
            <div role="dialog" aria-modal="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '16px' }}>
              <div style={{ backgroundColor: theme.modalBg, color: theme.textPrimary, padding: '24px', borderRadius: '28px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${theme.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>新增課堂</h3>
                  <button onClick={() => setShowAddModal(false)} style={closeButtonStyle} aria-label="關閉">{icons.close}</button>
                </div>

                <form onSubmit={handleSaveLesson} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>選擇預設課程</label>
                    <select
                      value={lessonForm.courseTypeId}
                      onChange={e => {
                        const selected = courseTypes.find(c => c.id === e.target.value);
                        if (selected) {
                          setLessonForm({
                            ...lessonForm,
                            courseTypeId: selected.id,
                            courseName: selected.name,
                            maxCapacity: selected.maxCapacity,
                            feeMode: selected.feeMode || 'per_person',
                            coachFee: selected.defaultCoachFee,
                            courtFee: selected.defaultCourtFee
                          });
                        }
                      }}
                      style={{ ...inputStyle, marginTop: '4px' }}>
                      {courseTypes.map(c => (
                        <option key={c.id} value={c.id} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>
                          {c.name} ({c.feeMode === 'per_person' ? '每人' : '整堂'}${c.defaultCoachFee} + 場地費${c.defaultCourtFee})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.5, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>課程名稱</label>
                      <input type="text" value={lessonForm.courseName} onChange={e => setLessonForm({ ...lessonForm, courseName: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>人數上限</label>
                      <input type="number" min="1" value={lessonForm.maxCapacity} onChange={e => setLessonForm({ ...lessonForm, maxCapacity: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.2, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>計費模式</label>
                      <select
                        value={lessonForm.feeMode}
                        onChange={e => setLessonForm({ ...lessonForm, feeMode: e.target.value })}
                        style={{ ...inputStyle, marginTop: '4px' }}>
                        <option value="per_person" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按每人收費</option>
                        <option value="per_lesson" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按整堂收費</option>
                      </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>課堂費 (HK$)</label>
                      <input type="number" value={lessonForm.coachFee} onChange={e => setLessonForm({ ...lessonForm, coachFee: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.2, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>場地費墊支人</label>
                      <select
                        value={lessonForm.courtPayer}
                        onChange={e => setLessonForm({ ...lessonForm, courtPayer: e.target.value })}
                        style={{ ...inputStyle, marginTop: '4px', marginBottom: lessonForm.courtPayer === '__CUSTOM__' ? '6px' : '0' }}>
                        {courtPayers.map(p => (
                          <option key={p} value={p} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>{p}</option>
                        ))}
                        <option value="__CUSTOM__" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>新增墊支人...</option>
                      </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>場地費 (HK$)</label>
                      <input type="number" value={lessonForm.courtFee} onChange={e => setLessonForm({ ...lessonForm, courtFee: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  {lessonForm.courtPayer === '__CUSTOM__' && (
                    <input
                      placeholder="請輸入新墊支人姓名"
                      value={lessonForm.customCourtPayer}
                      onChange={e => setLessonForm({ ...lessonForm, customCourtPayer: e.target.value })}
                      style={{ ...inputStyle, marginTop: '-4px', marginBottom: '4px' }}
                      required
                    />
                  )}

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>日期</label>
                    <input type="date" value={lessonForm.date} onChange={e => {
                      setLessonForm({ ...lessonForm, date: e.target.value });
                      selectDate(e.target.value);
                    }} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>開始時間</label>
                      <input type="time" value={lessonForm.startTime} onChange={e => handleStartTimeChange(e.target.value)} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>結束時間</label>
                      <input type="time" value={lessonForm.endTime} onChange={e => setLessonForm({ ...lessonForm, endTime: e.target.value })} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>球場地點</label>
                    <input placeholder="球場地點" value={lessonForm.court} onChange={e => setLessonForm({ ...lessonForm, court: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} />
                  </div>

                  <div
                    onClick={() => setSyncNewLessonToIOS(!syncNewLessonToIOS)}
                    style={{ backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer', userSelect: 'none', marginTop: '4px' }}>
                    <span style={{ fontSize: '14px', color: theme.textPrimary, fontWeight: '700' }}>
                      同時同步至 iOS 日曆 (透過捷徑)
                    </span>
                    <IOSToggle
                      checked={syncNewLessonToIOS}
                      onChange={(val) => setSyncNewLessonToIOS(val)}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                    <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#34c759', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      確認新增
                    </button>
                    <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '12px 20px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      取消
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showEditModal && (
            <div role="dialog" aria-modal="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2100, padding: '16px' }}>
              <div style={{ backgroundColor: theme.modalBg, color: theme.textPrimary, padding: '24px', borderRadius: '28px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${theme.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>修改課堂</h3>
                  <button onClick={() => setShowEditModal(false)} style={closeButtonStyle} aria-label="關閉">{icons.close}</button>
                </div>

                <form onSubmit={handleSaveLesson} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.5, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>課程名稱</label>
                      <input type="text" value={lessonForm.courseName} onChange={e => setLessonForm({ ...lessonForm, courseName: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>人數上限</label>
                      <input type="number" min="1" value={lessonForm.maxCapacity} onChange={e => setLessonForm({ ...lessonForm, maxCapacity: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.2, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>計費模式</label>
                      <select
                        value={lessonForm.feeMode}
                        onChange={e => setLessonForm({ ...lessonForm, feeMode: e.target.value })}
                        style={{ ...inputStyle, marginTop: '4px' }}>
                        <option value="per_person" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按每人收費</option>
                        <option value="per_lesson" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>按整堂收費</option>
                      </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>課堂費 (HK$)</label>
                      <input type="number" value={lessonForm.coachFee} onChange={e => setLessonForm({ ...lessonForm, coachFee: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1.2, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>場地費墊支人</label>
                      <select
                        value={courtPayers.includes(lessonForm.courtPayer) ? lessonForm.courtPayer : '__CUSTOM__'}
                        onChange={e => {
                          const val = e.target.value;
                          setLessonForm({
                            ...lessonForm,
                            courtPayer: val,
                            customCourtPayer: val === '__CUSTOM__' && !courtPayers.includes(lessonForm.courtPayer) ? lessonForm.courtPayer : ''
                          });
                        }}
                        style={{ ...inputStyle, marginTop: '4px' }}>
                        {courtPayers.map(p => (
                          <option key={p} value={p} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>{p}</option>
                        ))}
                        <option value="__CUSTOM__" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>新增墊支人...</option>
                      </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>場地費 (HK$)</label>
                      <input type="number" value={lessonForm.courtFee} onChange={e => setLessonForm({ ...lessonForm, courtFee: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} required />
                    </div>
                  </div>

                  {(lessonForm.courtPayer === '__CUSTOM__' || !courtPayers.includes(lessonForm.courtPayer)) && (
                    <input
                      placeholder="請輸入新墊支人姓名"
                      value={lessonForm.customCourtPayer || (courtPayers.includes(lessonForm.courtPayer) ? '' : lessonForm.courtPayer)}
                      onChange={e => setLessonForm({ ...lessonForm, customCourtPayer: e.target.value, courtPayer: '__CUSTOM__' })}
                      style={{ ...inputStyle, marginTop: '-4px', marginBottom: '4px' }}
                      required
                    />
                  )}

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>日期</label>
                    <input type="date" value={lessonForm.date} onChange={e => setLessonForm({ ...lessonForm, date: e.target.value })} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>開始時間</label>
                      <input type="time" value={lessonForm.startTime} onChange={e => handleStartTimeChange(e.target.value)} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>結束時間</label>
                      <input type="time" value={lessonForm.endTime} onChange={e => setLessonForm({ ...lessonForm, endTime: e.target.value })} required style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }} />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>球場地點</label>
                    <input placeholder="球場地點" value={lessonForm.court} onChange={e => setLessonForm({ ...lessonForm, court: e.target.value })} style={{ ...inputStyle, marginTop: '4px' }} />
                  </div>

                  <div
                    onClick={() => setSyncEditLessonToIOS(!syncEditLessonToIOS)}
                    style={{ backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer', userSelect: 'none', marginTop: '4px' }}>
                    <span style={{ fontSize: '14px', color: theme.textPrimary, fontWeight: '700' }}>
                      同時更新 iOS 日曆 (透過捷徑)
                    </span>
                    <IOSToggle
                      checked={syncEditLessonToIOS}
                      onChange={(val) => setSyncEditLessonToIOS(val)}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                    <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#ff9500', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      保存變更
                    </button>
                    <button type="button" onClick={() => setShowEditModal(false)} style={{ padding: '12px 20px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      取消
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {selectedLessonModal && (
            <div role="dialog" aria-modal="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '16px' }}>
              <div style={{ backgroundColor: theme.modalBg, color: theme.textPrimary, padding: '24px', borderRadius: '28px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${theme.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>{icons.shuttlecock} {selectedLessonModal.courseName} 詳情</h3>
                  <button onClick={() => setSelectedLessonModal(null)} style={closeButtonStyle} aria-label="關閉">{icons.close}</button>
                </div>

                <div style={{ fontSize: '14px', color: theme.textSecondary, lineHeight: '1.6', marginBottom: '14px' }}>
                  <div><strong>時間：</strong>{selectedLessonModal.date} {selectedLessonModal.startTime || selectedLessonModal.time}{selectedLessonModal.endTime ? ` - ${selectedLessonModal.endTime}` : ''}</div>
                  <div><strong>地點：</strong>{selectedLessonModal.court}</div>
                  <div><strong>計費模式：</strong>{selectedLessonModal.feeMode === 'per_person' ? '按每人收費' : '按整堂收費'}</div>
                  <div><strong>課堂費：</strong>HK${selectedLessonModal.coachFee} /{selectedLessonModal.feeMode === 'per_person' ? '人' : '堂'}</div>
                  <div><strong>場地費：</strong>HK${selectedLessonModal.courtFee} ({selectedLessonModal.courtPayer || '待定'})</div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#34c759', marginTop: '6px' }}>
                    預計總學費：HK${calculateTotalFee(selectedLessonModal)}
                  </div>
                </div>

                <div style={{ backgroundColor: theme.inputBg, padding: '14px', borderRadius: '16px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: theme.textPrimary }}>
                      學員名單 ({(selectedLessonModal.enrolledStudents || []).length} / {selectedLessonModal.maxCapacity}人)
                    </h4>
                    <span style={{ fontSize: '12px', color: theme.textMuted, display: 'flex', alignItems: 'center', gap: '4px' }}>{icons.lightbulb} 點擊學員列直接查看檔案</span>
                  </div>

                  {(selectedLessonModal.enrolledStudents || []).length === 0 ? (
                    <div style={{ fontSize: '14px', color: theme.textMuted, marginBottom: '8px' }}>尚無學員報名</div>
                  ) : (
                    (selectedLessonModal.enrolledStudents || []).map((st, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          const s = students.find(x => x.name === st.name);
                          if (s) {
                            setSelectedLessonModal(null);
                            setActiveTab('students');
                            setActiveStudentDetail(s);
                            setIsEditingDetail(false);
                          }
                        }}
                        style={{
                          display: 'flex', flexDirection: 'column', gap: '6px',
                          backgroundColor: theme.cardBg, padding: '10px 12px', borderRadius: '12px',
                          marginBottom: '8px', fontSize: '14px', border: `1px solid ${theme.border}`,
                          cursor: 'pointer', userSelect: 'none', color: theme.textPrimary
                        }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: st.isPaid ? '#34c759' : '#ff3b30', display: 'inline-block' }}></span>
                              {icons.user} {st.name}
                            </strong>
                            <span style={{ marginLeft: '6px', fontSize: '12px', fontWeight: '700', color: st.isPaid ? '#34c759' : '#ff3b30' }}>
                              ({st.isPaid ? '已付' : '未付'})
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleTogglePaidStatus(st.name); }}
                              style={{ padding: '4px 8px', fontSize: '12px', borderRadius: '8px', border: 'none', backgroundColor: st.isPaid ? '#ff9500' : '#34c759', color: '#fff', fontWeight: '700', cursor: 'pointer' }}>
                              {st.isPaid ? '設未付' : '設已付'}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleRemoveStudentFromLesson(st.name); }}
                              style={{ padding: '4px 8px', fontSize: '12px', borderRadius: '8px', border: 'none', backgroundColor: '#ff3b30', color: '#fff', fontWeight: '700', cursor: 'pointer' }}>
                              移除
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: theme.textSecondary }}>
                          <span>收款方式:</span>
                          <select
                            value={st.payMethod || 'FPS'}
                            onClick={e => e.stopPropagation()}
                            onChange={e => handleUpdatePayMethod(st.name, e.target.value)}
                            style={{ padding: '3px 6px', fontSize: '12px', borderRadius: '8px', border: `1px solid ${theme.inputBorder}`, backgroundColor: theme.inputBg, color: theme.inputText }}>
                            <option value="FPS" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>FPS (轉數快)</option>
                            <option value="PayMe" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>PayMe</option>
                            <option value="現金" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>現金</option>
                            <option value="銀行轉帳" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>銀行轉帳</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}

                  {(selectedLessonModal.enrolledStudents || []).length < selectedLessonModal.maxCapacity ? (
                    <div style={{ marginTop: '12px', borderTop: `1px dashed ${theme.border}`, paddingTop: '10px' }}>
                      <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '6px', color: theme.textPrimary }}>加入學員至此班課：</div>
                      <select
                        value={addStudentSelect}
                        onChange={e => {
                          setAddStudentSelect(e.target.value);
                          if (e.target.value !== '__CUSTOM__') setAddStudentCustom('');
                        }}
                        style={{ ...inputStyle, fontSize: '14px', marginBottom: addStudentSelect === '__CUSTOM__' ? '8px' : '0' }}>
                        <option value="" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>-- 從已登記學員中選擇 --</option>
                        {students.map(s => <option key={s.id} value={s.name} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>{s.name}</option>)}
                        <option value="__CUSTOM__" style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>輸入新學員...</option>
                      </select>

                      {addStudentSelect === '__CUSTOM__' && (
                        <input
                          placeholder="請輸入新學員姓名..."
                          value={addStudentCustom}
                          onChange={e => setAddStudentCustom(e.target.value)}
                          style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }}
                          required
                        />
                      )}

                      <button
                        onClick={handleAddStudentToLesson}
                        style={{ width: '100%', padding: '10px', marginTop: '8px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                        加入此課堂
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '14px', color: '#ff3b30', marginTop: '8px', textAlign: 'center', fontWeight: '700' }}>人數已滿（上限 {selectedLessonModal.maxCapacity} 人）</div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    onClick={() => syncToIOSShortcut(selectedLessonModal, true)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: '#0071e3', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                    {icons.calendarPlus} 同步至 iOS 日曆
                  </button>
                  <button
                    onClick={() => handleOpenRenewModal(selectedLessonModal)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: '#ff9500', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                    {icons.refresh} 續堂 (可選時間)
                  </button>
                  <button
                    onClick={() => {
                      setLessonForm({
                        id: selectedLessonModal.id,
                        courseTypeId: '1',
                        courseName: selectedLessonModal.courseName,
                        maxCapacity: selectedLessonModal.maxCapacity,
                        feeMode: selectedLessonModal.feeMode || 'per_person',
                        coachFee: selectedLessonModal.coachFee,
                        courtFee: selectedLessonModal.courtFee,
                        courtPayer: selectedLessonModal.courtPayer || '待定',
                        customCourtPayer: '',
                        date: selectedLessonModal.date,
                        startTime: selectedLessonModal.startTime || selectedLessonModal.time || '19:00',
                        endTime: selectedLessonModal.endTime || '21:00',
                        court: selectedLessonModal.court
                      });
                      setSyncEditLessonToIOS(autoSyncIOS);
                      setShowEditModal(true);
                    }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px', backgroundColor: theme.inputBg, color: theme.textPrimary, border: 'none', borderRadius: '16px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                    {icons.edit} 修改課堂
                  </button>
                </div>
              </div>
            </div>
          )}

          {showRenewModal && (
            <div role="dialog" aria-modal="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2150, padding: '16px' }}>
              <div style={{ backgroundColor: theme.modalBg, color: theme.textPrimary, padding: '24px', borderRadius: '28px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${theme.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>{icons.refresh} 續堂安排</h3>
                  <button onClick={() => setShowRenewModal(false)} style={closeButtonStyle} aria-label="關閉">{icons.close}</button>
                </div>

                <form onSubmit={handleConfirmRenewLesson} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>續堂日期</label>
                    <input
                      type="date"
                      value={renewForm.date}
                      onChange={e => setRenewForm({ ...renewForm, date: e.target.value })}
                      required
                      style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>開始時間</label>
                      <input
                        type="time"
                        value={renewForm.startTime}
                        onChange={e => setRenewForm({ ...renewForm, startTime: e.target.value })}
                        required
                        style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>結束時間</label>
                      <input
                        type="time"
                        value={renewForm.endTime}
                        onChange={e => setRenewForm({ ...renewForm, endTime: e.target.value })}
                        required
                        style={{ ...inputStyle, width: '100%', maxWidth: '100%', marginTop: '4px' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>球場地點</label>
                    <input
                      placeholder="球場地點"
                      value={renewForm.court}
                      onChange={e => setRenewForm({ ...renewForm, court: e.target.value })}
                      style={{ ...inputStyle, marginTop: '4px' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', color: theme.textSecondary, fontWeight: '700' }}>場地費墊支人</label>
                    <select
                      value={renewForm.courtPayer}
                      onChange={e => setRenewForm({ ...renewForm, courtPayer: e.target.value })}
                      style={{ ...inputStyle, marginTop: '4px' }}>
                      {courtPayers.map(p => (
                        <option key={p} value={p} style={{ backgroundColor: theme.cardBg, color: theme.textPrimary }}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div
                    onClick={() => setRenewForm({ ...renewForm, keepStudents: !renewForm.keepStudents })}
                    style={{ backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer', userSelect: 'none' }}>
                    <span style={{ fontSize: '14px', color: theme.textPrimary, fontWeight: '700' }}>
                      帶入原學員名單 (付款狀態重置)
                    </span>
                    <IOSToggle
                      checked={renewForm.keepStudents}
                      onChange={(val) => setRenewForm({ ...renewForm, keepStudents: val })}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div
                    onClick={() => setRenewForm({ ...renewForm, syncToIOS: !renewForm.syncToIOS })}
                    style={{ backgroundColor: theme.inputBg, padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer', userSelect: 'none' }}>
                    <span style={{ fontSize: '14px', color: theme.textPrimary, fontWeight: '700' }}>
                      同時同步至 iOS 日曆 (透過捷徑)
                    </span>
                    <IOSToggle
                      checked={renewForm.syncToIOS}
                      onChange={(val) => setRenewForm({ ...renewForm, syncToIOS: val })}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                    <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#ff9500', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      確認續堂
                    </button>
                    <button type="button" onClick={() => setShowRenewModal(false)} style={{ padding: '12px 20px', backgroundColor: '#86868b', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                      取消
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <nav
            ref={navContainerRef}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0,
              backgroundColor: isDarkMode ? 'rgba(30, 30, 30, 0.85)' : 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
              borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
              display: 'flex', justifyContent: 'space-around', alignItems: 'center',
              paddingTop: '8px', paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 12px))',
              zIndex: 1000, maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box'
            }}>
            <div style={{
              position: 'absolute',
              top: '8px',
              bottom: 'calc(8px + env(safe-area-inset-bottom, 12px))',
              left: `${capsuleStyle.left}px`,
              width: `${capsuleStyle.width}px`,
              opacity: capsuleStyle.opacity,
              transition: 'left 0.35s cubic-bezier(0.25, 1, 0.5, 1), width 0.35s cubic-bezier(0.25, 1, 0.5, 1)',
              backgroundColor: isDarkMode ? 'rgba(0, 113, 227, 0.25)' : 'rgba(0, 113, 227, 0.12)',
              borderRadius: '16px',
              pointerEvents: 'none',
              zIndex: 1
            }} />

            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={el => tabRefs.current[tab.id] = el}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: 1,
                    border: 'none', backgroundColor: 'transparent',
                    color: isActive ? '#0071e3' : theme.textMuted,
                    fontSize: '12px', fontWeight: isActive ? '700' : '500',
                    cursor: 'pointer', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', gap: '3px', position: 'relative', zIndex: 2,
                    padding: '6px 0',
                    transition: 'color 0.3s'
                  }}>
                  <div style={{
                    transform: isActive ? 'scale(1.15)' : 'scale(1)',
                    transition: 'transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    {icons[tab.icon]}
                  </div>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      );
    }

    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(
      <ErrorBoundary>
        <BadmintonCoachApp />
      </ErrorBoundary>
    );
