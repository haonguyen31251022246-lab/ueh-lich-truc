import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CalendarDays, Users, ClipboardList, CheckCircle2,
  ChevronLeft, ChevronRight, Sparkles, Download,
  ShieldCheck, UserRound, CalendarCheck, Send, LogOut
} from 'lucide-react';
import { supabase } from './lib/supabase';
import uehLogo from './images/UEH.jpg';
import loginCover from './images/login-cover.png';
const SHIFTS = ['Sáng', 'Chiều', 'Tối'];
const STUDENTS = [
  'Nguyễn Xuân Quang', 'Trần Lư Vĩ Tài', 'Đoàn Thu Hằng', 'Nguyễn Thành Khánh Hưng',
  'Vũ Hải Đăng', 'Thái Hùng', 'Nguyễn Hải Hào', 'Phạm Hoàng Lan Phương',
  'Ngô Việt Ngân', 'Lý Gia Hân', 'Phan Thanh Nguyên', 'Võ Thị Tố Nga',
  'Ngô Thùy Dương', 'Nguyễn Hồ Uyên Thư', 'Phạm Thị Trúc Đào', 'Nguyễn Phú Hội',
  'Đỗ Thị Hồng Ngọc', 'Nguyễn Văn Gia Khánh', 'Dương Song Huy', 'Lê Hoàng Thảo Linh',
  'Thảo Nguyên'
];
const MALE_STUDENTS = [
  'Nguyễn Xuân Quang',
  'Trần Lư Vĩ Tài',
  'Nguyễn Thành Khánh Hưng',
  'Vũ Hải Đăng',
  'Thái Hùng',
  'Nguyễn Hải Hào',
  'Nguyễn Phú Hội',
  'Nguyễn Văn Gia Khánh',
];
const initial = {
  availability: {},
  assignments: {},
  publishedMonths: {},
  closedDays: [],
  closedShifts: {},
  attendance: {},
  busy: {},
  notificationEmails: [],
  extraActivities: [],
  target: 2
};

const key = (y, m, d) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const monthDays = (month) => {
  const [y, m] = month.split('-').map(Number);
  return Array.from(
    { length: new Date(y, m, 0).getDate() },
    (_, i) => key(y, m, i + 1)
  );
};
const isWeekend = (day) => {
  const [year, month, date] = day.split('-').map(Number);
  const weekDay = new Date(year, month - 1, date).getDay();

  return weekDay === 0 || weekDay === 6;
};
// Xác định vị trí ngày đầu tháng khi lịch bắt đầu từ Thứ 2.
const monthStartOffset = (month) => {
  const [y, m] = month.split('-').map(Number);
  return (new Date(y, m - 1, 1).getDay() + 6) % 7;
};
const avail = (data, day, shift) =>
  data.availability?.[day]?.[shift] || [];

const assigned = (data, day, shift) =>
  data.assignments?.[day]?.[shift] || [];

const label = (month) => {
  const [y, m] = month.split('-');
  return `Tháng ${Number(m)} / ${y}`;
};

const fmt = (day) =>
  new Date(day + 'T00:00:00').toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  });

export default function App() {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [role, setRole] = useState('student');
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
const [newPassword, setNewPassword] = useState('');
const [confirmPassword, setConfirmPassword] = useState('');
const [passwordLoading, setPasswordLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [student, setStudent] = useState(STUDENTS[0]);
  const [month, setMonth] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
});
  const [swapDate, setSwapDate] = useState(
  new Date().toLocaleDateString('en-CA')
);
const [swapShift, setSwapShift] = useState('Sáng');
const [showAllFreeMembers, setShowAllFreeMembers] = useState(false);
  const [notice, setNotice] = useState('');
  const [busyMode, setBusyMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
  return localStorage.getItem('ueh-theme') || 'day';
});

useEffect(() => {
  localStorage.setItem('ueh-theme', theme);
}, [theme]);
  const [emailDraft, setEmailDraft] = useState('');
  const [bankInfo, setBankInfo] = useState({ bank_name: '', bank_account_number: '', bank_account_holder: '' });
  const [bankLoading, setBankLoading] = useState(false);
  const [bankSaving, setBankSaving] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const skipNextSave = useRef(false);
  const latestDataRef = useRef(data);
  latestDataRef.current = data;
  const lastActivityRef = useRef(Date.now());
  const autoLogoutRef = useRef(false);
  const days = useMemo(() => monthDays(month), [month]);
  const isPublished = !!data.publishedMonths?.[month];
  // Đổi mật khẩu tài khoản
  const handleChangePassword = async (e) => {
  e.preventDefault();
  if (newPassword.length < 6) {
    setNotice('Mật khẩu mới phải có ít nhất 6 ký tự.');
    return;
  }

  console.log('Độ dài mật khẩu mới:', newPassword.length);
console.log('Độ dài xác nhận:', confirmPassword.length);
console.log('Hai mật khẩu giống nhau:', newPassword === confirmPassword);

if (newPassword !== confirmPassword) {
  setNotice('Mật khẩu xác nhận không khớp.');
  return;
}

  setPasswordLoading(true);
  setNotice('');

  const { error } = await supabase.auth.updateUser({
    password: newPassword
  });

  setPasswordLoading(false);

  if (error) {
    setNotice('Đổi mật khẩu thất bại: ' + error.message);
    return;
  }
  setNewPassword('');
  setConfirmPassword('');
  setShowPasswordForm(false);
  setNotice('Đổi mật khẩu thành công!');
};
  // Đăng xuất tài khoản.
const handleLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    setNotice('Đăng xuất thất bại. Vui lòng thử lại.');
    return;
  }
  setSession(null);
  setProfile(null);
  setLoginPassword('');
  setRole('student');
  setBusyMode(false);
  setNotice('');
};
// Tự động đăng xuất sau 30 phút không hoạt động.
useEffect(() => {
  if (!session) {
    lastActivityRef.current = Date.now();
    autoLogoutRef.current = false;
    return;
  }

  const IDLE_LIMIT = 30 * 60 * 1000;

  const updateActivity = () => {
    lastActivityRef.current = Date.now();
  };
  const activityEvents = [
    'pointerdown',
    'keydown',
    'scroll',
    'touchstart',
    'mousemove'
  ];
  activityEvents.forEach(event => {
    window.addEventListener(event, updateActivity, { passive: true });
  });
  const checkIdle = setInterval(async () => {
    if (
      !autoLogoutRef.current &&
      Date.now() - lastActivityRef.current >= IDLE_LIMIT
    ) {
      autoLogoutRef.current = true;
      const { error } = await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setLoginPassword('');
      setRole('student');
      setBusyMode(false);
      setNotice(
        error
          ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
          : 'Bạn đã tự động đăng xuất do không hoạt động trong 30 phút.'
      );
    }
  }, 1000);
  return () => {
    activityEvents.forEach(event => {
      window.removeEventListener(event, updateActivity);
    });
    clearInterval(checkIdle);
  };
}, [session]);
const handleLogin = async (e) => {
  e.preventDefault();
  if (!loginUsername.trim() || !loginPassword) {
    setNotice('Vui lòng nhập tên đăng nhập và mật khẩu.');
    return;
  }
  setAuthLoading(true);
  setNotice('');
  try {
    const username = loginUsername.trim().toLowerCase();
    const { data: authData, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: `${username}@uehlichtruc.com`,
        password: loginPassword
      });
    if (loginError) throw loginError;
    const { data: userProfile, error: profileError } =
      await supabase
        .from('profiles')
        .select('id, username, full_name, role, is_active')
        .eq('id', authData.user.id)
        .single();
    if (profileError) throw profileError;
    if (!userProfile.is_active) {
      await supabase.auth.signOut();
      throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    }
    setSession(authData.session);
    setProfile(userProfile);
    setStudent(userProfile.full_name);
    setRole(userProfile.role === 'admin' ? 'admin' : 'student');
    setLoginPassword('');
    setNotice(`Xin chào ${userProfile.full_name}!`);
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    setNotice(error.message || 'Đăng nhập thất bại.');
  } finally {
    setAuthLoading(false);
  }
};
// Khôi phục phiên đăng nhập khi mở lại ứng dụng.
useEffect(() => {
  let cancelled = false;
  const restoreSession = async () => {
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!data.session) return;
      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, full_name, role, is_active')
        .eq('id', data.session.user.id)
        .single();
      if (profileError) throw profileError;
      if (!userProfile.is_active) {
        await supabase.auth.signOut();
        if (!cancelled) {
          setNotice('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
        }
        return;
      }
      if (cancelled) return;
      setSession(data.session);
      setProfile(userProfile);
      setStudent(userProfile.full_name);
      setRole(userProfile.role === 'admin' ? 'admin' : 'student');
      setLoginUsername(userProfile.username);
      setNotice('');
    } catch (error) {
      console.error('Lỗi khôi phục đăng nhập:', error);
    } finally {
      if (!cancelled) setAuthLoading(false);
    }
  };
  restoreSession();
  return () => {
    cancelled = true;
  };
}, []);
  // Tải dữ liệu lịch sau khi đăng nhập.
useEffect(() => {
  if (!session?.user?.id) {
    setDataReady(false);
    setLoading(false);
    setLoadError(false);
    return;
  }
  setLoading(true);
  setDataReady(false);
  setLoadError(false);
    let cancelled = false;
    let channel;
    let availabilityChannel;
    const fetchData = async () => {
      try {
        const { data: result, error } = await supabase
          .from('app_state')
          .select('data')
          .eq('id', 1)
          .maybeSingle();

        if (error) throw error;
        if (cancelled) return;

        if (result?.data) {
  skipNextSave.current = true;
  setData({ ...initial, ...result.data });
} else {
  const { error: insertError } = await supabase
    .from('app_state')
    .upsert({ id: 1, data: initial }, { onConflict: 'id' });

  if (insertError) throw insertError;
  skipNextSave.current = true;
  setData(initial);
}

// Tải toàn bộ đăng ký rảnh từ bảng riêng, chia thành từng đợt
let availabilityRows = [];
const PAGE_SIZE = 1000;

for (let from = 0; ; from += PAGE_SIZE) {
  const { data: rows, error: availabilityError } = await supabase
    .from('availability_entries')
    .select('day, shift, member')
    .range(from, from + PAGE_SIZE - 1);
  if (availabilityError) throw availabilityError;
  availabilityRows.push(...(rows || []));
  if (!rows || rows.length < PAGE_SIZE) break;
}
if (cancelled) return;
const availability = {};
(availabilityRows || []).forEach((row) => {
  availability[row.day] ??= {};
  availability[row.day][row.shift] ??= [];
  if (!availability[row.day][row.shift].includes(row.member)) {
    availability[row.day][row.shift].push(row.member);
  }
});
setData((prev) => ({
  ...prev,
  availability,
}));
        setDataReady(true);
        availabilityChannel = supabase
  .channel('availability-entry-changes')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'availability_entries'
  }, (payload) => {
    if (cancelled) return;
    setData((prev) => {
      const n = structuredClone(prev);
      n.availability ??= {};
      const row = payload.eventType === 'DELETE'
        ? payload.old
        : payload.new;
      if (!row?.day || !row?.shift || !row?.member) return n;
      n.availability[row.day] ??= {};
      n.availability[row.day][row.shift] ??= [];
      const a = n.availability[row.day][row.shift];
      if (payload.eventType === 'DELETE') {
        n.availability[row.day][row.shift] =
          a.filter((x) => x !== row.member);
      } else if (!a.includes(row.member)) {
        n.availability[row.day][row.shift] = [...a, row.member];
      }

      return n;
    });
  })
  .subscribe();
        channel = supabase
          .channel('app-state-changes')
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'app_state',
            filter: 'id=eq.1'
          }, (payload) => {
            if (cancelled || !payload.new?.data) return;

            skipNextSave.current = true;
setData((prev) => ({
  ...initial,
  ...payload.new.data,
  availability: prev.availability || {},
}));
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              console.info('Đã kết nối Supabase Realtime.');
            }
            if (status === 'CHANNEL_ERROR') {
              console.error('Không thể kết nối Supabase Realtime.');
            }
          });
      } catch (error) {
  console.error('Lỗi tải dữ liệu:', error);
  if (!cancelled) {
    setDataReady(false);
    setLoadError(true);
  }
} finally {
  if (!cancelled) {
    setLoading(false);
  }
}
    };

    fetchData();

    return () => {
  cancelled = true;
  if (channel) supabase.removeChannel(channel);
  if (availabilityChannel) supabase.removeChannel(availabilityChannel);
};
}, [session?.user?.id, reloadKey]);

  // Tự động lưu dữ liệu lên Supabase sau khi người dùng thay đổi.
  useEffect(() => {
    if (!dataReady) return;

    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      const { error } = await supabase
        .from('app_state')
        .update({
  data: (() => {
    const { availability, ...otherData } = data;
    return otherData;
  })(),
  updated_at: new Date().toISOString()
})
        .eq('id', 1);

      if (error) {
        console.error('Lỗi lưu dữ liệu:', error);
        setNotice('Lưu dữ liệu thất bại. Vui lòng thử lại.');
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [data, dataReady]);

  // Chuyển tháng.
  const changeMonth = (n) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    );
  };

  // Tải thông tin ngân hàng của thành viên đang chọn.
  useEffect(() => {
    if (!session || !profile) return;
    let cancelled = false;
    const loadBankInfo = async () => {
      setBankLoading(true);
      setBankInfo({ bank_name: '', bank_account_number: '', bank_account_holder: '' });
      try {
        let targetUserId = profile.id;
        if (profile.role === 'admin') {
          const { data: targetProfile, error: targetError } = await supabase
            .from('profiles').select('id').eq('full_name', student).maybeSingle();
          if (targetError) throw targetError;
          targetUserId = targetProfile?.id;
        }
        if (!targetUserId) return;
        const { data: bankRow, error } = await supabase
          .from('bank_accounts')
          .select('bank_name, bank_account_number, bank_account_holder')
          .eq('user_id', targetUserId)
          .maybeSingle();
        if (error) throw error;
        if (!cancelled && bankRow) setBankInfo(bankRow);
      } catch (error) {
        console.error('Không tải được thông tin ngân hàng:', error);
        if (!cancelled) setNotice('Không tải được thông tin ngân hàng.');
      } finally {
        if (!cancelled) setBankLoading(false);
      }
    };
    loadBankInfo();
    return () => { cancelled = true; };
  }, [session, profile, student]);

  const saveBankInfo = async (e) => {
    e.preventDefault();
    if (!bankInfo.bank_name.trim() || !bankInfo.bank_account_number.trim() || !bankInfo.bank_account_holder.trim()) {
      setNotice('Vui lòng nhập đủ ngân hàng, số tài khoản và tên chủ tài khoản.');
      return;
    }
    setBankSaving(true);
    setNotice('');
    try {
      let targetUserId = profile.id;
      if (profile.role === 'admin') {
        const { data: targetProfile, error: targetError } = await supabase
          .from('profiles').select('id').eq('full_name', student).maybeSingle();
        if (targetError) throw targetError;
        targetUserId = targetProfile?.id;
      }
      if (!targetUserId) throw new Error('Không tìm thấy tài khoản thành viên tương ứng.');
      const { error } = await supabase.from('bank_accounts').upsert({
        user_id: targetUserId,
        bank_name: bankInfo.bank_name.trim(),
        bank_account_number: bankInfo.bank_account_number.trim(),
        bank_account_holder: bankInfo.bank_account_holder.trim(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
      if (error) throw error;
      setNotice('Đã lưu thông tin tài khoản ngân hàng.');
    } catch (error) {
      console.error('Lưu thông tin ngân hàng thất bại:', error);
      setNotice('Lưu thông tin ngân hàng thất bại: ' + (error.message || 'Vui lòng thử lại.'));
    } finally {
      setBankSaving(false);
    }
  };
// Giáo viên đóng hoặc mở lại một ngày trực.
const toggleClosedDay = async (day) => {
  const isClosed = (latestDataRef.current.closedDays || []).includes(day);

  if (!isClosed) {
    // Xóa đăng ký rảnh của ngày nghỉ khỏi Supabase.
    const { error } = await supabase
      .from('availability_entries')
      .delete()
      .eq('day', day);

    if (error) {
      console.error('Không thể xóa đăng ký ngày nghỉ:', error);
      setNotice('Không thể cập nhật ngày nghỉ. Vui lòng thử lại.');
      return;
    }

    setData((p) => {
      const n = structuredClone(p);

      n.closedDays = [
        ...(n.closedDays || []).filter(d => d !== day),
        day
      ];

      // Xóa dữ liệu đăng ký và phân công trong ngày nghỉ.
      if (n.availability) delete n.availability[day];
      if (n.assignments) delete n.assignments[day];
      if (n.busy) delete n.busy[day];

      n.publishedMonths ??= {};
      delete n.publishedMonths[day.slice(0, 7)];

      return n;
    });

    setNotice(
      `Đã đánh dấu ${fmt(day)} là ngày nghỉ. Tháng này cần công bố lại.`
    );
  } else {
    setData((p) => {
      const n = structuredClone(p);

      n.closedDays = (n.closedDays || []).filter(d => d !== day);

      n.publishedMonths ??= {};
      delete n.publishedMonths[day.slice(0, 7)];

      return n;
    });

    setNotice(
      `Đã mở lại ngày ${fmt(day)}. Sinh viên có thể đăng ký ca.`
    );
  }
};
// Giáo viên đóng hoặc mở lại một ca trực riêng.
const toggleClosedShift = async (day, shift) => {
  const closed = latestDataRef.current.closedShifts?.[day] || [];
  const isClosed = closed.includes(shift);

  // Nếu đang mở ca, xóa đăng ký rảnh của ca đó trên Supabase.
  if (!isClosed) {
    const { error } = await supabase
      .from('availability_entries')
      .delete()
      .eq('day', day)
      .eq('shift', shift);

    if (error) {
      console.error('Lỗi đóng ca:', error);
      setNotice('Không thể đóng ca. Vui lòng thử lại.');
      return;
    }
  }

  setData((p) => {
    const n = structuredClone(p);

    n.closedShifts ??= {};
    n.closedShifts[day] ??= [];

    if (isClosed) {
      // Mở lại ca.
      n.closedShifts[day] =
        n.closedShifts[day].filter(s => s !== shift);
    } else {
      // Đóng ca và xóa dữ liệu riêng của ca đó.
      n.closedShifts[day] = [
        ...n.closedShifts[day],
        shift
      ];

      if (n.availability?.[day]) {
        delete n.availability[day][shift];
      }

      if (n.assignments?.[day]) {
        delete n.assignments[day][shift];
      }

      if (n.busy?.[day]) {
        delete n.busy[day][shift];
      }

      if (n.attendance?.[day]) {
        delete n.attendance[day][shift];
      }
    }

    n.publishedMonths ??= {};
    delete n.publishedMonths[day.slice(0, 7)];

    return n;
  });

  setNotice(
    isClosed
      ? `Đã mở lại ca ${shift} ngày ${fmt(day)}.`
      : `Đã cho nghỉ ca ${shift} ngày ${fmt(day)} và xóa phân công của ca này.`
  );
};
  // Thành viên đăng ký thời gian rảnh.
  const toggleAvail = async (day, shift) => {
      if ((data.closedDays || []).includes(day)) {
    setNotice('Ngày này đã được giáo viên đánh dấu nghỉ.');
    return;
  }
  if ((data.closedShifts?.[day] || []).includes(shift)) {
  setNotice(`Ca ${shift} đã được giáo viên cho nghỉ.`);
  return;
}
    if (data.publishedMonths?.[day.slice(0, 7)]) {
      setNotice('Tháng này đã công bố lịch và khóa đăng ký.');
      return;
    }

    const isSelected = avail(data, day, shift).includes(student);

    const query = isSelected
      ? supabase
          .from('availability_entries')
            .delete()
            .eq('day', day)
            .eq('shift', shift)
            .eq('member', student)
      : supabase
          .from('availability_entries')
          .insert([{ day, shift, member: student }]);
    const { error } = await query;
    if (error) {
      console.error('Lỗi đăng ký thời gian rảnh:', error);
      setNotice('Lưu đăng ký thất bại. Vui lòng thử lại.');
      return;
    }
    setData((p) => {
      const n = structuredClone(p);
      n.availability ??= {};
      n.availability[day] ??= {};
      const a = n.availability[day][shift] || [];
      n.availability[day][shift] = isSelected
        ? a.filter((x) => x !== student)
        : [...a, student];

      return n;
    });
    setNotice('Đã lưu lựa chọn thời gian rảnh.');
  };
  // Thành viên bật/tắt báo bận.
  const toggleBusy = async (day, shift) => {
      if ((data.closedDays || []).includes(day)) {
    setNotice('Ngày này là ngày nghỉ, không thể báo bận.');
    return;
  }
  if ((data.closedShifts?.[day] || []).includes(shift)) {
  setNotice(`Ca ${shift} đã nghỉ, không thể báo bận.`);
  return;
}
    const current = data.busy?.[day]?.[shift] || [];
    const isBusy = current.includes(student);
    const action = isBusy ? 'cancel' : 'busy';

    setData((p) => {
      const n = structuredClone(p);
      n.busy ??= {};
      n.busy[day] ??= {};

      const members = n.busy[day][shift] || [];
      n.busy[day][shift] = isBusy
        ? members.filter((name) => name !== student)
        : [...members, student];
      return n;
    });
    setNotice(isBusy ? 'Đã hủy báo bận.' : 'Đã cập nhật trạng thái báo bận.');
    try {
      const { error } = await supabase.functions.invoke('notify-busy', {
        body: {
          member: student,
          day,
          shift,
          action,
          recipients: data.notificationEmails || []
        }
      });
      if (error) {
        console.warn('Chưa gửi được email báo bận:', error.message);
      }
    } catch (error) {
      console.warn('Chức năng gửi email chưa được cấu hình:', error);
    }
  };
  const addNotificationEmail = () => {
    const email = emailDraft.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotice('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if ((data.notificationEmails || []).includes(email)) {
      setNotice('Email này đã có trong danh sách.');
      return;
    }
    setData((p) => ({
      ...p,
      notificationEmails: [...(p.notificationEmails || []), email]
    }));
    setEmailDraft('');
    setNotice('Đã thêm email nhận thông báo.');
  };
  const removeNotificationEmail = (email) => {
    setData((p) => ({
      ...p,
      notificationEmails: (p.notificationEmails || []).filter(
        (item) => item !== email
      )
    }));
  };
  // Giáo viên thêm hoặc bỏ thành viên khỏi ca trực.
 
// Giáo viên thêm hoặc bỏ thành viên khỏi ca trực.

const toggleAssign = (day, shift, name) => {
  const latest = latestDataRef.current;
  const current = assigned(latest, day, shift);
  const isRemoving = current.includes(name);
  // Không cho phân công vào ca đã được cho nghỉ.
if (
  (latest.closedShifts?.[day] || []).includes(shift) &&
  !isRemoving
) {
  setNotice(`Ca ${shift} ngày ${fmt(day)} đã được cho nghỉ.`);
  return;
}
  // Cuối tuần chỉ được phân công ca Tối.
  if (isWeekend(day) && shift !== 'Tối' && !isRemoving) {
    setNotice('Thứ Bảy và Chủ Nhật chỉ có ca Tối.');
    return;
  }

  // Cho phép bỏ phân công bất cứ lúc nào.
  if (isRemoving) {
    setData((p) => {
      const n = structuredClone(p);
      n.assignments ??= {};
      n.assignments[day] ??= {};
      n.assignments[day][shift] =
        (n.assignments[day][shift] || []).filter(x => x !== name);
      n.publishedMonths ??= {};
      delete n.publishedMonths[day.slice(0, 7)];
      return n;
    });

    setNotice('Đã bỏ thành viên khỏi ca trực. Tháng này cần công bố lại.');
    return;
  }

  // Kiểm tra đăng ký rảnh đúng ca.
  if (!avail(latest, day, shift).includes(name)) {
    setNotice('Chỉ được phân công thành viên đã đăng ký rảnh đúng ca này.');
    return;
  }

  // Không phân công người đã báo bận.
  if ((latest.busy?.[day]?.[shift] || []).includes(name)) {
    setNotice('Thành viên này đã báo bận, không thể phân công.');
    return;
  }

  if (current.length >= 2) {
    setNotice('Ca này đã đủ 2 thành viên.');
    return;
  }

  setData((p) => {
    const n = structuredClone(p);
    n.assignments ??= {};
    n.assignments[day] ??= {};

    const currentNow = n.assignments[day][shift] || [];

    if (currentNow.includes(name) || currentNow.length >= 2) {
      return p;
    }

    n.assignments[day][shift] = [...currentNow, name];
    n.publishedMonths ??= {};
    delete n.publishedMonths[day.slice(0, 7)];

    return n;
  });

  setNotice('Đã cập nhật phân công. Tháng này cần công bố lại.');
};
  // Đề xuất phân công tự động.
const suggest = () => {
  const n = structuredClone(data);
  const MAX_TRIALS = 500;
  const FAIRNESS_LIMIT = 0.05;

  // Xóa phân công cũ của riêng tháng đang xem.
  days.forEach(day => {
    delete n.assignments[day];
  });

  // Đếm số ca rảnh thực tế của từng thành viên.
  const availabilityCounts = Object.fromEntries(
    STUDENTS.map(name => [name, 0])
  );

  const slots = [];

  days
  .filter(day => !(data.closedDays || []).includes(day))
  .forEach(day => {
  const shiftsForDay = isWeekend(day)
    ? ['Tối']
    : SHIFTS;
  shiftsForDay.forEach(shift => {

  // Bỏ qua ca đã được giáo viên cho nghỉ.
  if ((data.closedShifts?.[day] || []).includes(shift)) {
    return;
  }

  const busyMembers = new Set(
        n.busy?.[day]?.[shift] || []
      );

      // Chỉ lấy người đăng ký rảnh và không báo bận.
      const candidates = [
        ...new Set(avail(n, day, shift) || [])
      ].filter(name =>
        STUDENTS.includes(name) &&
        !busyMembers.has(name)
      );

      candidates.forEach(name => {
        availabilityCounts[name]++;
      });

      const males = candidates.filter(name =>
        MALE_STUDENTS.includes(name)
      );

      const females = candidates.filter(name =>
        !MALE_STUDENTS.includes(name)
      );

      slots.push({
        day,
        shift,
        candidates,
        difficulty: Math.min(males.length, females.length)
      });
    });
  });

  let best = null;

  // Thử nhiều phương án để tìm lịch công bằng nhất.
  for (let trial = 0; trial < MAX_TRIALS; trial++) {
    const trialAssignments = {};

    const assignedCounts = Object.fromEntries(
      STUDENTS.map(name => [name, 0])
    );

    const usedByDay = {};

    days.forEach(day => {
      trialAssignments[day] = {};
      usedByDay[day] = new Set();
    });

    // Ưu tiên xét các ca khó phân công trước.
    const orderedSlots = [...slots].sort((a, b) =>
      (a.difficulty + Math.random() * 1.5) -
      (b.difficulty + Math.random() * 1.5)
    );

    // Chọn người có tỷ lệ phân công thấp nhất.
    const chooseMember = pool => {
      const available = pool.filter(name =>
        assignedCounts[name] < availabilityCounts[name]
      );

      available.sort((a, b) => {
        const rateA =
          (assignedCounts[a] + 1) /
          Math.max(1, availabilityCounts[a]);

        const rateB =
          (assignedCounts[b] + 1) /
          Math.max(1, availabilityCounts[b]);

        return (
          rateA - rateB ||
          assignedCounts[a] - assignedCounts[b] ||
          Math.random() - 0.5
        );
      });

      return available[0] || null;
    };

    orderedSlots.forEach(({ day, shift, candidates }) => {
      const selected = [];
      const usedToday = usedByDay[day];

      // Tất cả các ca đều cần 1 nam và 1 nữ.
      const males = candidates.filter(name =>
        MALE_STUDENTS.includes(name) &&
        !usedToday.has(name)
      );

      const females = candidates.filter(name =>
        !MALE_STUDENTS.includes(name) &&
        !usedToday.has(name)
      );

      const male = chooseMember(males);
      const female = chooseMember(females);

      // Có người thuộc giới tính nào thì phân công người đó.
      // Nếu thiếu nam hoặc nữ thì để trống vị trí còn thiếu.
      if (male) {
        selected.push(male);
        usedToday.add(male);
        assignedCounts[male]++;
      }

      if (female) {
        selected.push(female);
        usedToday.add(female);
        assignedCounts[female]++;
      }

      trialAssignments[day][shift] = selected;
    });

    // Tính tổng lượt phân công.
    const totalAssigned = Object.values(
      assignedCounts
    ).reduce((sum, value) => sum + value, 0);

    // Tính tỷ lệ phân công của từng người.
    const rates = STUDENTS
      .filter(name => availabilityCounts[name] > 0)
      .map(name =>
        assignedCounts[name] / availabilityCounts[name]
      );

    const spread = rates.length > 1
      ? Math.max(...rates) - Math.min(...rates)
      : 0;

    const averageRate = rates.length
      ? rates.reduce((sum, rate) => sum + rate, 0) / rates.length
      : 0;

    const variance = rates.length
      ? rates.reduce(
          (sum, rate) =>
            sum + Math.pow(rate - averageRate, 2),
          0
        ) / rates.length
      : 0;

    // Ưu tiên phân công được nhiều người nhất,
    // sau đó ưu tiên tỷ lệ công bằng nhất.
    const isBetter =
      !best ||
      totalAssigned > best.totalAssigned ||
      (
        totalAssigned === best.totalAssigned &&
        spread < best.spread - 1e-10
      ) ||
      (
        totalAssigned === best.totalAssigned &&
        Math.abs(spread - best.spread) <= 1e-10 &&
        variance < best.variance
      );

    if (isBetter) {
      best = {
        assignments: trialAssignments,
        totalAssigned,
        spread,
        variance
      };
    }
  }

  // Lưu phương án tốt nhất.
  days.forEach(day => {
    n.assignments[day] = best.assignments[day];
  });

  // Kiểm tra các ca còn thiếu người.
  let unfilled = 0;
  const missingDetails = [];

  slots.forEach(({ day, shift }) => {
    const picked = n.assignments?.[day]?.[shift] || [];

    const hasMale = picked.some(name =>
      MALE_STUDENTS.includes(name)
    );

    const hasFemale = picked.some(name =>
      !MALE_STUDENTS.includes(name)
    );

    if (!hasMale) {
      unfilled++;
      missingDetails.push(
        `${day.split('-').reverse().join('/')} ca ${shift}: thiếu nam`
      );
    }

    if (!hasFemale) {
      unfilled++;
      missingDetails.push(
        `${day.split('-').reverse().join('/')} ca ${shift}: thiếu nữ`
      );
    }
  });

  // Hủy trạng thái công bố của tháng hiện tại.
  n.publishedMonths ??= {};
  delete n.publishedMonths[month];

  setData(n);

  const spreadPercent = best.spread * 100;
  const achieved = best.spread <= FAIRNESS_LIMIT + 1e-10;

  setNotice(
    `Đã đề xuất lịch sau ${MAX_TRIALS} lượt tìm kiếm. ` +
    `Tổng cộng ${best.totalAssigned} lượt phân công. ` +
    `Chênh lệch tỷ lệ cao nhất và thấp nhất: ${spreadPercent.toFixed(2)} điểm phần trăm.` +
    (
      achieved
        ? ' Đạt giới hạn 5 điểm phần trăm.'
        : ' Chưa đạt giới hạn 5 điểm phần trăm; hệ thống đã chọn phương án tốt nhất tìm được.'
    ) +
    (
      unfilled > 0
        ? ` Còn ${unfilled} vị trí thiếu người.`
        : ' Tất cả ca đều đủ 1 nam và 1 nữ.'
    ) +
    (
      missingDetails.length > 0
        ? ' Chi tiết: ' + missingDetails.join('; ') + '.'
        : ''
    )
  );
};
  // Xuất file Excel.
  const exportExcel = async () => {
    setExportLoading(true);
    let bankByName = {};
    try {
      const [{ data: profilesData, error: profilesError }, { data: bankData, error: bankError }] = await Promise.all([
        supabase.from('profiles').select('id, full_name'),
        supabase.from('bank_accounts').select('user_id, bank_name, bank_account_number, bank_account_holder')
      ]);
      if (profilesError) throw profilesError;
      if (bankError) throw bankError;
      const nameById = Object.fromEntries((profilesData || []).map(p => [p.id, p.full_name]));
      (bankData || []).forEach(row => {
        const fullName = nameById[row.user_id];
        if (fullName) bankByName[fullName] = row;
      });
    } catch (error) {
      console.error('Không thể tải thông tin ngân hàng để xuất Excel:', error);
      setNotice('Không tải được dữ liệu ngân hàng. Excel chưa được xuất; vui lòng thử lại.');
      setExportLoading(false);
      return;
    }
    const workbook = XLSX.utils.book_new();
    const assignmentRows = [['Ngày', 'Ca', 'Thành viên được phân công']];
    const attendanceRows = [['Ngày', 'Ca', 'Thành viên', 'Trạng thái']];
    const memberStats = {};

    STUDENTS.forEach((name) => {
      memberStats[name] = {
        registered: 0,
        assigned: 0,
        present: 0,
        absent: 0,
        unchecked: 0
      };
    });

    days.forEach((d) => {
      SHIFTS.forEach((s) => {
        const available = avail(data, d, s);
        const assignedMembers = assigned(data, d, s);

        available.forEach((name) => {
          if (memberStats[name]) memberStats[name].registered++;
        });

        assignedMembers.forEach((name) => {
          assignmentRows.push([d, s, name]);

          if (memberStats[name]) memberStats[name].assigned++;

          const status = data.attendance?.[d]?.[s]?.[name] || 'Chưa điểm danh';
          attendanceRows.push([d, s, name, status]);

          if (memberStats[name]) {
            if (status === 'Có mặt') memberStats[name].present++;
            else if (status === 'Vắng mặt') memberStats[name].absent++;
            else memberStats[name].unchecked++;
          }
        });
      });
    });

        // Tổng hợp phụ cấp từ các hoạt động bổ sung.
    const extraStats = {};

    STUDENTS.forEach((name) => {
      extraStats[name] = {
        participated: 0,
        present: 0,
        absent: 0,
        unchecked: 0
      };
    });

    const extraActivityRows = [[
      'Ngày',
      'Tên hoạt động',
      'Thành viên',
      'Trạng thái',
      'Phụ cấp (VNĐ)'
    ]];

    (data.extraActivities || []).forEach((activity) => {
      (activity.participants || []).forEach((name) => {
        const status =
          activity.attendance?.[name] || 'Chưa điểm danh';

        const allowance = status === 'Có mặt' ? 50000 : 0;

        extraActivityRows.push([
          activity.date,
          activity.title,
          name,
          status,
          allowance
        ]);

        if (extraStats[name]) {
          extraStats[name].participated++;

          if (status === 'Có mặt') {
            extraStats[name].present++;
          } else if (status === 'Vắng mặt') {
            extraStats[name].absent++;
          } else {
            extraStats[name].unchecked++;
          }
        }
      });
    });

    const paymentRows = [[
      'Thành viên',
      'Số ca đăng ký',
      'Số ca được phân công',
      'Ca trực có mặt',
      'Ca trực vắng',
      'Ca trực chưa điểm danh',
      'Phụ cấp trực (VNĐ)',
      'Số hoạt động tham gia',
      'Hoạt động có mặt',
      'Hoạt động vắng',
      'Hoạt động chưa điểm danh',
      'Phụ cấp hoạt động (VNĐ)',
      'Tổng phụ cấp (VNĐ)',
      'Ngân hàng',
      'Số tài khoản',
      'Tên chủ tài khoản'
    ]];

    STUDENTS.forEach((name) => {
      const s = memberStats[name];
      const extra = extraStats[name];

      const dutyAllowance = s.present * 50000;
      const extraAllowance = extra.present * 50000;
      const totalAllowance = dutyAllowance + extraAllowance;

      paymentRows.push([
        name,
        s.registered,
        s.assigned,
        s.present,
        s.absent,
        s.unchecked,
        dutyAllowance,
        extra.participated,
        extra.present,
        extra.absent,
        extra.unchecked,
        extraAllowance,
        totalAllowance,
        bankByName[name]?.bank_name || '',
        bankByName[name]?.bank_account_number || '',
        bankByName[name]?.bank_account_holder || ''
      ]);
    });

    const sheets = [
      ['Phan cong', assignmentRows],
      ['Diem danh', attendanceRows],
      ['Hoat dong bo sung', extraActivityRows],
      ['Tong hop thanh toan', paymentRows]
    ];
    sheets.forEach(([name, rows]) => {
      const sheet = XLSX.utils.aoa_to_sheet(rows);
      const headerRange = XLSX.utils.decode_range(sheet['!ref']);

      for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        const cell = sheet[cellAddress];

        if (cell) {
          cell.s = {
            font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
            fill: { fgColor: { rgb: '005F69' } },
            alignment: {
              horizontal: 'center',
              vertical: 'center',
              wrapText: true
            }
          };
        }
      }

      for (let row = 1; row <= headerRange.e.r; row++) {
        for (let col = 0; col <= headerRange.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = sheet[cellAddress];

          if (cell) {
            cell.s = {
              alignment: {
                vertical: 'center',
                horizontal: col === 0 ? 'left' : 'center'
              }
            };
          }
        }
      }

      sheet['!cols'] = rows[0].map((header, col) => {
        const maxLength = Math.max(
          String(header).length,
          ...rows.slice(1).map((row) => String(row[col] ?? '').length)
        );

        return { wch: Math.min(Math.max(maxLength + 4, 14), 35) };
      });

      sheet['!freeze'] = { xSplit: 0, ySplit: 1 };
      sheet['!autofilter'] = { ref: sheet['!ref'] };

      XLSX.utils.book_append_sheet(workbook, sheet, name);
    });

    XLSX.writeFile(workbook, `UEH-tong-hop-lich-truc-${month}.xlsx`);
    setExportLoading(false);
  };

  // Danh sách ca trực của thành viên.
  const myAssignments = days.flatMap((d) =>
    SHIFTS.filter((s) => assigned(data, d, s).includes(student))
      .map((s) => ({ day: d, shift: s }))
  );

  // Thống kê tổng lượt đăng ký và phân công.
  const totalAvail = days.reduce(
    (n, d) => n + SHIFTS.reduce((x, s) => x + avail(data, d, s).length, 0),
    0
  );

  const totalAssigned = days.reduce(
    (n, d) => n + SHIFTS.reduce((x, s) => x + assigned(data, d, s).length, 0),
    0
  );

  // Công bố lịch tháng hiện tại.
  const publishMonth = () => {
    setData((p) => ({
      ...p,
      publishedMonths: {
        ...p.publishedMonths,
        [month]: true
      }
    }));

    setNotice('Đã công bố lịch trực chính thức.');
  };

  // Hủy công bố tháng hiện tại.
  const unpublishMonth = () => {
    setData((p) => {
      const publishedMonths = { ...p.publishedMonths };
      delete publishedMonths[month];
      return { ...p, publishedMonths };
    });

    setNotice('Đã hủy công bố. Giáo viên có thể điều chỉnh lịch.');
  };

  if (
  loading ||
  (session && profile && !dataReady && !loadError)
) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 16,
      background: theme === 'night' ? '#101820' : '#f3f5f9',
      color: theme === 'night' ? '#ffffff' : '#17324d',
      fontFamily: 'Arial, sans-serif'
    }}>
      <style>{`
        @keyframes scheduleSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <img
        src={uehLogo}
        alt="UEH"
        style={{
          width: 75,
          height: 75,
          objectFit: 'contain'
        }}
      />

      <div style={{
        width: 38,
        height: 38,
        border: '4px solid rgba(8, 125, 137, 0.2)',
        borderTopColor: '#08a6b5',
        borderRadius: '50%',
        animation: 'scheduleSpin 0.8s linear infinite'
      }} />

      <h3 style={{ margin: 0 }}>
        Đang tải dữ liệu lịch trực...
      </h3>

      <p style={{ margin: 0, opacity: 0.7 }}>
        Vui lòng chờ trong giây lát.
      </p>
    </div>
  );
}

if (session && profile && loadError) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 16,
      padding: 24,
      textAlign: 'center',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h3>Không tải được dữ liệu lịch trực</h3>

      <p>
        Vui lòng kiểm tra kết nối mạng và thử lại.
      </p>

      <button
        type="button"
        onClick={() => setReloadKey(key => key + 1)}
        style={{
          padding: '12px 24px',
          border: 'none',
          borderRadius: 10,
          background: '#087d89',
          color: '#ffffff',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        Thử tải lại
      </button>
    </div>
  );
}

if (!session || !profile) {
  return (
    <>
      <style>{`
        .login-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 60px;
  padding: 40px 5vw;
  box-sizing: border-box;
  background: #f3f5f9;
  font-family: Arial, sans-serif;
}

        .login-cover {
  width: 45%;
  min-height: 0;
  overflow: hidden;
}

        .login-cover img {
  width: 100%;
  height: auto;
  min-height: 0;
  object-fit: contain;
  display: block;
}
        .login-panel {
  width: 45%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  box-sizing: border-box;
}
        .login-form {
          width: 100%;
          max-width: 420px;
          background: white;
          padding: 36px;
          border-radius: 18px;
          box-shadow: 0 8px 30px rgba(0,0,0,0.08);
          box-sizing: border-box;
        }

        @media (max-width: 700px) {
          .login-layout {
            flex-direction: column;
          }

          .login-cover {
            width: 100%;
            min-height: 230px;
            height: 230px;
          }

          .login-cover img {
            min-height: 230px;
            height: 230px;
          }

          .login-panel {
            width: 100%;
            padding: 24px 16px;
          }

          .login-form {
            padding: 26px;
          }
        }
      `}</style>

      <div className="login-layout">
        <div className="login-cover">
          <img src={loginCover} alt="UEH Green Living Hub" />
        </div>

        <div className="login-panel">
          <form className="login-form" onSubmit={handleLogin}>
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <img
                src={uehLogo}
                alt="UEH Logo"
                style={{ width: 75, height: 75, objectFit: 'contain' }}
              />
              <h2>ĐỘI TỰ QUẢN UEH</h2>
              <p>Đăng nhập hệ thống lịch trực</p>
            </div>

            <label style={{ display: 'block', marginBottom: 8 }}>
              Tên đăng nhập
            </label>

            <input
              type="text"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              placeholder="Nhập tên đăng nhập"
              autoComplete="username"
              style={{
                width: '100%',
                padding: 12,
                marginBottom: 16,
                boxSizing: 'border-box',
                border: '1px solid #ccc',
                borderRadius: 8
              }}
            />

            <label style={{ display: 'block', marginBottom: 8 }}>
              Mật khẩu
            </label>

            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              style={{
                width: '100%',
                padding: 12,
                marginBottom: 16,
                boxSizing: 'border-box',
                border: '1px solid #ccc',
                borderRadius: 8
              }}
            />

            {notice && (
              <p style={{ color: '#c0392b', fontSize: 14 }}>
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              style={{
                width: '100%',
                padding: 13,
                border: 'none',
                borderRadius: 8,
                background: '#0756a5',
                color: '#fff',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              {authLoading ? 'Đang đăng nhập...' : 'ĐĂNG NHẬP'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
  return (
    <div className={`shell theme-${theme}`}>
      <aside className={mobileMenuOpen ? 'mobile-menu-open' : ''}>
        <button
  type="button"
  className="mobile-menu-toggle"
  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
>
  {mobileMenuOpen ? '✕ Đóng menu' : '☰ Menu'}
</button>
        <div className="brand">
          <img
            src={uehLogo}
            alt="UEH Logo"
            style={{ width: 45, height: 45, objectFit: 'contain' }}
          />
          <div>
            <b>ĐỘI TỰ QUẢN UEH</b>
            <small>Lịch trực</small>
          </div>
        </div>

        <p className="side-label">KHÔNG GIAN LÀM VIỆC</p>

        <button
          className={role === 'student' ? 'nav active' : 'nav'}
          onClick={() => setRole('student')}
        >
          <UserRound />
          Thành viên
        </button>

        {profile?.role === 'admin' && (
  <button
    className={role === 'admin' ? 'nav active' : 'nav'}
    onClick={() => setRole('admin')}
  >
    <ClipboardList />
    Thầy cô
  </button>
)}
        <button
  type="button"
  className="nav password-button"
  onClick={() => {
    setShowPasswordForm(!showPasswordForm);
    setNotice('');
  }}
  style={{
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '12px',
    marginBottom: '10px',
    padding: '13px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: '#087d89',
    color: '#ffffff',
    border: '1px solid #36c5d0',
    borderRadius: '12px',
    boxShadow: '0 5px 12px rgba(0,0,0,0.25)',
    fontWeight: '700',
    cursor: 'pointer'
  }}
>
  <ShieldCheck />
  Đổi mật khẩu
</button>
{showPasswordForm && (
  <form
    onSubmit={handleChangePassword}
    style={{
      padding: '12px',
      margin: '8px 0',
      background: '#f5f7fa',
      borderRadius: '10px'
    }}
  >
    <p style={{ fontWeight: '600', marginBottom: '10px' }}>
      Đổi mật khẩu
    </p>
    <input
      type="password"
      placeholder="Mật khẩu mới"
      value={newPassword}
      onChange={(e) => setNewPassword(e.target.value)}
      required
      style={{ width: '100%', padding: '9px', marginBottom: '8px' }}
    />
    <input
      type="password"
      placeholder="Nhập lại mật khẩu mới"
      value={confirmPassword}
      onChange={(e) => setConfirmPassword(e.target.value)}
      required
      style={{ width: '100%', padding: '9px', marginBottom: '8px' }}
    />
    <button type="submit" disabled={passwordLoading}>
      {passwordLoading ? 'Đang đổi...' : 'Xác nhận đổi mật khẩu'}
    </button>
    <button
      type="button"
      onClick={() => {
        setShowPasswordForm(false);
        setNewPassword('');
        setConfirmPassword('');
        setNotice('');
      }}
      style={{ marginLeft: '6px' }}
    >
      Hủy
    </button>
    {notice && (
      <p style={{ fontSize: '12px', marginTop: '8px' }}>
        {notice}
      </p>
    )}
  </form>
)}
<button
  type="button"
  className="nav logout-button"
  onClick={handleLogout}
>
  <LogOut />
  Đăng xuất
</button>

<section
  className="free-member-panel"
  style={{
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    background: 'rgba(255,255,255,0.07)',
    color: '#fff'
  }}
>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8
    }}
  >
    <Users size={18} />
    <b>Người rảnh để đổi ca</b>
  </div>

  <p style={{ fontSize: 12, opacity: 0.8, marginBottom: 10 }}>
    Chọn ngày để tìm người có thể đổi ca.
  </p>

  <input
    type="date"
    value={swapDate}
    onChange={(e) => setSwapDate(e.target.value)}
    style={{
      width: '100%',
      padding: 8,
      borderRadius: 8,
      border: '1px solid rgba(255,255,255,0.2)',
      marginBottom: 12,
      boxSizing: 'border-box'
    }}
  />
<div style={{ display: 'flex', gap: 5, marginBottom: 12 }}>
  {SHIFTS.map((shift) => (
    <button
      key={shift}
      type="button"
      onClick={() => setSwapShift(shift)}
      style={{
        flex: 1,
        padding: '7px 4px',
        borderRadius: 7,
        border: 'none',
        cursor: 'pointer',
        background: swapShift === shift ? '#36b99a' : 'rgba(255,255,255,0.1)',
        color: '#fff',
        fontSize: 12,
        fontWeight: swapShift === shift ? 700 : 400
      }}
    >
      {shift}
    </button>
  ))}
</div>
  <div
    style={{
      maxHeight: 260,
      overflowY: 'auto'
    }}
  >
    
{(() => {
  const freeNames = avail(data, swapDate, swapShift);

  return (
    <div>
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          color: '#9ee7d4',
          marginBottom: 8
        }}
      >
        Người rảnh ca {swapShift} ({freeNames.length})
      </div>

      {freeNames.length > 0 ? (
        freeNames.map((name) => (
          <div
            key={name}
            style={{
              fontSize: 12,
              padding: '7px 8px',
              marginBottom: 5,
              background: 'rgba(255,255,255,0.06)',
              borderRadius: 6
            }}
          >
            <UserRound size={13} style={{ marginRight: 6 }} />
            {name}
          </div>
        ))
      ) : (
        <div style={{ fontSize: 12, opacity: 0.65 }}>
          Chưa có người đăng ký rảnh ca {swapShift} vào ngày này.
        </div>
      )}
    </div>
  );
})()}
  </div>
</section>
      </aside>
      {/* Trang trí Tết: cành đào và cành mai */}
      <main className={busyMode && role === 'student' ? 'busy-mode' : ''}>
        <div className="tet-real-decoration" aria-hidden="true">
  <img src="/tet-dao.gif" alt="" className="tet-real-peach" />
  <img src="/tet-mai.gif" alt="" className="tet-real-apricot" />
</div>
        <header>
          <div>
            <small>HỆ THỐNG QUẢN LÝ LỊCH TRỰC</small>
            <h1>
              {role === 'student'
                ? (busyMode ? 'Đăng ký báo bận' : 'Đăng ký thời gian rảnh')
                : 'Tổng quan phân công'}
            </h1>
          </div>
          <div className="header-actions">
  <button
    className="theme-toggle"
    onClick={() => setTheme(current => current === 'day' ? 'night' : 'day')}
    type="button"
    aria-label="Chuyển đổi chế độ ngày và đêm"
  >
    <span className="theme-toggle-sky">
      <span className="theme-toggle-orb"></span>
    </span>

    <span>{theme === 'day' ? 'Ban ngày' : 'Ban đêm'}</span>
  </button>

  <span className={isPublished ? 'pill done' : 'pill'}>
    {isPublished ? 'Đã công bố' : 'Đang nhận đăng ký'}
  </span>
</div>
        </header>
        {notice && (
          <div className="notice">
            <CheckCircle2 />
            {notice}
            <button onClick={() => setNotice('')}>×</button>
          </div>
        )}
        <section className="monthbar">
          <div>
            <h2>{label(month)}</h2>
            <p>
              {role === 'student'
                ? (busyMode
                  ? 'Chọn những ngày và ca bạn không thể tham gia trực.'
                  : 'Chọn những ngày và ca bạn có thể tham gia trực.')
                : 'Tổng hợp thời gian rảnh và phân công thành viên.'}
            </p>
          </div>
          <div className="monthnav">
            <button onClick={() => changeMonth(-1)}>
              <ChevronLeft />
            </button>
            {label(month)}
            <button onClick={() => changeMonth(1)}>
              <ChevronRight />
            </button>
          </div>
        </section>
        {!(busyMode && role === 'student') && (
          <div className="stats">
            <Stat
              icon={<CalendarDays />}
              title="Ngày trong tháng"
              value={days.length}
            />
            <Stat
              icon={<Users />}
              title="Lượt đăng ký rảnh"
              value={totalAvail}
            />
            <Stat
              icon={<CheckCircle2 />}
              title="Lượt phân công"
              value={totalAssigned}
            />
          </div>
        )}
        {role === 'student' ? (
          <>
            <section className="panel identity">
  <div style={{
    display: 'flex',
    alignItems: 'end',
    gap: 12,
    flexWrap: 'wrap'
  }}>
    <div className="identity-select">
      <label>Họ và Tên</label>
      <select
        value={student}
        disabled={profile?.role !== 'admin'}
        onChange={(e) => setStudent(e.target.value)}
      >
        {profile?.role === 'admin' ? (
          STUDENTS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))
        ) : (
          <option value={profile?.full_name || student}>
            {profile?.full_name || student}
          </option>
        )}
      </select>
    </div>

    <button
      type="button"
      className={`busy-toggle ${busyMode ? 'active' : ''}`}
      onClick={() => setBusyMode((v) => !v)}
      style={{
        width: 'auto',
        minWidth: 0,
        padding: '9px 16px',
        fontSize: 13,
        margin: 0,
        whiteSpace: 'nowrap'
      }}
    >
      {busyMode ? 'Thoát báo bận' : 'Báo Bận'}
    </button>
  </div>
</section>
            <section className="panel bank-account-panel">
              <div className="panel-title">
                <div>
                  <h3>Thông tin tài khoản ngân hàng</h3>
                  <p>Thông tin này dùng để tổng hợp thanh toán phụ cấp, chỉ thành viên và quản trị viên được truy cập.</p>
                </div>
                <span className="tag">THANH TOÁN</span>
              </div>
              {bankLoading ? (
                <p className="empty">Đang tải thông tin ngân hàng...</p>
              ) : (
                <form onSubmit={saveBankInfo} style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6 }}>Ngân hàng</label>
                    <input value={bankInfo.bank_name} onChange={(e) => setBankInfo(p => ({ ...p, bank_name: e.target.value }))} placeholder="VD: Vietcombank" required style={{ width: '100%', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6 }}>Số tài khoản</label>
                    <input value={bankInfo.bank_account_number} onChange={(e) => setBankInfo(p => ({ ...p, bank_account_number: e.target.value }))} placeholder="Nhập số tài khoản" inputMode="numeric" required style={{ width: '100%', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6 }}>Tên chủ tài khoản</label>
                    <input value={bankInfo.bank_account_holder} onChange={(e) => setBankInfo(p => ({ ...p, bank_account_holder: e.target.value }))} placeholder="Tên trên tài khoản" required style={{ width: '100%', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'end' }}>
                    <button className="primary" type="submit" disabled={bankSaving} style={{ width: '100%' }}>
                      {bankSaving ? 'Đang lưu...' : 'Lưu thông tin ngân hàng'}
                    </button>
                  </div>
                </form>
              )}
            </section>
            <section className="panel official-calendar">
              <div className="panel-title">
                <div>
                  <h3>
                    <CalendarDays />
                    {busyMode ? 'Lịch trực chính thức' : 'Lịch đăng ký theo tháng'}
                  </h3>
                  <p>
                    {busyMode
                      ? 'Chọn các ca bạn đang bận để thông báo cho thầy cô.'
                      : 'Nhấn vào ca để đánh dấu thời gian bạn có thể tham gia trực.'}
                  </p>
                </div>
                <span className="tag">SÁNG · CHIỀU · TỐI</span>
              </div>
              {isPublished && (
                <div className="warning">
                  Tháng này đã công bố lịch. Bạn vẫn có thể cập nhật trạng thái báo bận.
                </div>
              )}

<div className="calendar">
  {Array.from({ length: monthStartOffset(month) }, (_, i) => (
    <div key={`empty-${i}`} />
  ))}

  {days.map((d) => {
    const date = new Date(d + 'T00:00:00');

    return (
      <div className="day" key={d}>
        <div className="dayhead">
          <b>{Number(d.slice(-2))}</b>
          <small>
            {date.toLocaleDateString('vi-VN', {
              weekday: 'short'
            })}
          </small>
        </div>

        {(data.closedDays || []).includes(d) ? (
          <div
            style={{
              padding: '12px 8px',
              margin: '6px 0',
              borderRadius: 10,
              background: 'rgba(220, 38, 38, 0.12)',
              color: '#dc2626',
              fontWeight: 800,
              textAlign: 'center',
              border: '1px solid rgba(220, 38, 38, 0.3)'
            }}
          >
            NGÀY NGHỈ
          </div>
        ) : (
          <>
            {SHIFTS
              .filter((sh) => {
                const isWeekend =
                  date.getDay() === 0 || date.getDay() === 6;
                return !isWeekend || sh === 'Tối';
              })             
.map((sh) => {
  const on = avail(data, d, sh).includes(student);
  const as = assigned(data, d, sh).includes(student);
  const busy = (data.busy?.[d]?.[sh] || []).includes(student);

  const closedShift =
    (data.closedShifts?.[d] || []).includes(sh);

  return (
    closedShift ? (
      <div
        key={sh}
        style={{
          padding: '9px 6px',
          margin: '4px 0',
          borderRadius: 8,
          background: 'rgba(220, 38, 38, 0.12)',
          color: '#dc2626',
          border: '1px solid rgba(220, 38, 38, 0.3)',
          fontWeight: 800,
          fontSize: 11,
          textAlign: 'center'
        }}
      >
        {sh}
        <div style={{ fontSize: 10, marginTop: 3 }}>
          ĐÃ NGHỈ
        </div>
      </div>
    ) : (
      <button
        type="button"
        key={sh}
        disabled={isPublished && !busyMode}
        onClick={() =>
          busyMode
            ? toggleBusy(d, sh)
            : toggleAvail(d, sh)
        }
        className={`shift ${busy ? 'busy' : ''} ${on ? 'on' : ''} ${as ? 'as' : ''}`}
      >
        {sh}{busy ? ' · Bận' : ''}
        {busy
          ? <span>!</span>
          : on
            ? <CheckCircle2 />
            : <span className="circle" />}
      </button>
    )
  );
})}
          </>
        )}
      </div>
          );
  })}
</div>
                  {!busyMode && (
  <div className="footnote">
                  <b>
                    {days.reduce(
                      (n, d) => n + SHIFTS.filter(
                        (s) => avail(data, d, s).includes(student)
                      ).length,
                      0
                    )}
                  </b>
                  {' '}khung giờ · Dữ liệu tự lưu trên máy chủ
                </div>
              )}
            </section>
            {!busyMode && (
              <section className="panel assigned-calendar">
                <div className="panel-title">
                  <div>
                    <h3><CalendarCheck /> Lịch trực chính thức của tôi</h3>
                    <p>Các ca được thầy cô phân công.</p>
                  </div>
                </div>
                {myAssignments.length ? (
                 myAssignments.map((x) => {
  const coWorkers = assigned(data, x.day, x.shift)
    .filter((name) => name !== student);

  return (
    <div className="assign-row" key={x.day + x.shift}>
      <b>{fmt(x.day)}</b>
      <span>Ca {x.shift}</span>

      <small className="assign-coworkers">
        Trực cùng: {coWorkers.length > 0
          ? coWorkers.join(', ')
          : 'Chưa có người trực cùng'}
      </small>

      <em>Đã phân công</em>
    </div>
  );
})
               
                ) : (
                  <div className="empty">
                    Chưa có ca trực chính thức trong tháng này.
                  </div>
                )}
                         </section>
            )}
            {!busyMode && (
              <StudentAttendance
                days={days}
                data={data}
                studentName={
                  profile?.role === 'admin'
                    ? student
                    : (profile?.full_name || student)
                }
              />
            )}

            {!busyMode && (
              <StudentExtraActivities
                data={data}
                studentName={
                  profile?.role === 'admin'
                    ? student
                    : (profile?.full_name || student)
                }
              />
            )}
          </>
        ) : (      <>
            <section className="admin-head">
  <div>
    <h2>Quản lý đăng ký & phân công</h2>
    <p>Hệ thống đề xuất; thầy cô kiểm tra và quyết định cuối cùng.</p>
  </div>

  <div style={{
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    alignItems: 'center'
  }}>
    <button
      className="secondary"
      onClick={exportExcel}
      disabled={exportLoading}
    >
      <Download />
      {exportLoading ? 'Đang xuất...' : 'Xuất Files'}
    </button>

    <button className="primary" onClick={suggest}>
      <Sparkles />
      Đề xuất phân công
    </button>

    {isPublished && (
      <button className="secondary" onClick={unpublishMonth}>
        Hủy công bố lịch
      </button>
    )}

    <button
      className="primary"
      onClick={publishMonth}
      disabled={isPublished}
    >
      <Send />
      {isPublished ? 'Đã công bố' : 'Công bố lịch trực'}
    </button>
  </div>
</section>
            
<section className="panel setting">
  <div>
    <b>Số thành viên mục tiêu mỗi ca</b>
    <small>
      Áp dụng cho đề xuất tự động. Mỗi ca cần 1 nam và 1 nữ.
      Nếu thiếu người ở giới tính nào, vị trí đó sẽ để trống.
    </small>
  </div>

  <select
    value={data.target}
    onChange={(e) => {
      const publishedMonths = { ...data.publishedMonths };
      delete publishedMonths[month];

      setData((p) => ({
        ...p,
        target: Number(e.target.value),
        publishedMonths
      }));

      setNotice(
        'Đã thay đổi số thành viên mục tiêu. Tháng này cần kiểm tra và công bố lại.'
      );
    }}
  >
    {[1, 2, 3, 4, 5, 6].map((n) => (
      <option value={n} key={n}>
        {n} Thành viên / ca
      </option>
    ))}
  </select>
</section>
            <AdminDays
  days={days}
  data={data}
  toggleAssign={toggleAssign}
  toggleClosedDay={toggleClosedDay}
  toggleClosedShift={toggleClosedShift}
/>

<StudentStats days={days} data={data} />
<Attendance
  days={days}
  data={data}
  setData={setData}
/>
<ExtraActivities
  data={data}
  setData={setData}
/>
<section className="panel">
  <div className="panel-title">
    <div>
      <h3><CalendarCheck /> Các ca đang có người báo bận</h3>
      <p>Danh sách tổng hợp theo tháng đang xem.</p>
    </div>
  </div>
  {days.some((d) =>
    SHIFTS.some((sh) => (data.busy?.[d]?.[sh] || []).length)
  ) ? (
    <div style={{
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  maxHeight: 320,
  overflowY: 'auto',
  paddingRight: 8
}}>
      {days
        .filter((d) =>
          SHIFTS.some((sh) => (data.busy?.[d]?.[sh] || []).length)
        )
        .map((d) => {
          const busyShifts = SHIFTS.filter(
            (sh) => (data.busy?.[d]?.[sh] || []).length
          );

          return (
            <div
              key={d}
              style={{
                padding: '12px 14px',
                border: '1px solid var(--border)',
                borderRadius: 10,
                background: 'var(--card)'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8
              }}>
                <b>{fmt(d)}</b>
                <span className="tag">
                  {busyShifts.length} ca
                </span>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 7
              }}>
                {busyShifts.map((sh) => (
                  <div
                    key={sh}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      flexWrap: 'wrap',
                      fontSize: 14
                    }}
                  >
                    <span className="tag">{sh}</span>
                    <span style={{ flex: 1 }}>
                      {(data.busy?.[d]?.[sh] || []).join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
    </div>
  ) : (
    <p className="empty">
      Chưa có thành viên báo bận trong tháng này.
    </p>
  )}
</section>

<section className="panel">
  <div className="panel-title">
    <div>
      <h3><Send /> Gmail nhận thông báo</h3>
      <p>Thêm, sửa hoặc xóa địa chỉ nhận email báo bận.</p>
    </div>
  </div>

  <div style={{
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap'
  }}>
    <input
      type="email"
      value={emailDraft}
      onChange={(e) => setEmailDraft(e.target.value)}
      placeholder="Nhập địa chỉ Gmail"
      style={{ flex: '1 1 240px', minWidth: 0 }}
    />
    <button className="primary" onClick={addNotificationEmail}>
      Thêm Gmail
    </button>
  </div>

  {(data.notificationEmails || []).length ? (
    (data.notificationEmails || []).map((email) => (
      <div className="assign-row" key={email}>
        <b>{email}</b>
        <span style={{
          marginLeft: 'auto',
          display: 'flex',
          gap: 8
        }}>
          <button
            className="secondary"
            onClick={() => {
              const next = window.prompt(
                'Sửa địa chỉ Gmail:',
                email
              );
              if (next === null) return;
              const value = next.trim().toLowerCase();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                setNotice('Địa chỉ email không hợp lệ.');
                return;
              }
              setData((p) => ({
                ...p,
                notificationEmails: [
                  ...new Set(
                    (p.notificationEmails || []).map(
                      (x) => x === email ? value : x
                    )
                  )
                ]
              }));
            }}
          >
            Sửa
          </button>
          <button
            className="secondary"
            onClick={() => removeNotificationEmail(email)}
          >
            Xóa
          </button>
        </span>
      </div>
    ))
  ) : (
    <p className="empty">Chưa có Gmail nhận thông báo.</p>
  )}
</section>
  </>
        )}
        <footer>
          ĐỘI TỰ QUẢN UEH · Đăng ký thời gian rảnh và phân công
        </footer>
      </main>
    </div>
  );
}
function ExtraActivities({ data, setData }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(
    new Date().toLocaleDateString('en-CA')
  );
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const activities = data.extraActivities || [];

  const toggleMember = (name) => {
    setSelectedMembers((prev) =>
      prev.includes(name)
        ? prev.filter((x) => x !== name)
        : [...prev, name]
    );
  };

  const createActivity = (e) => {
    e.preventDefault();

    if (!title.trim()) {
      alert('Vui lòng nhập tên hoạt động.');
      return;
    }

    if (selectedMembers.length === 0) {
      alert('Vui lòng chọn ít nhất một thành viên.');
      return;
    }

    const newActivity = {
      id: Date.now(),
      title: title.trim(),
      date,
      description: description.trim(),
      participants: selectedMembers,
      attendance: {}
    };

    setData((prev) => ({
      ...prev,
      extraActivities: [
        ...(prev.extraActivities || []),
        newActivity
      ]
    }));

    setTitle('');
    setDescription('');
    setSelectedMembers([]);

    alert('Đã tạo hoạt động thành công!');
  };
  const saveActivity = (e) => {
    e.preventDefault();

    if (!title.trim()) {
      alert('Vui lòng nhập tên hoạt động.');
      return;
    }

    if (selectedMembers.length === 0) {
      alert('Vui lòng chọn ít nhất một thành viên.');
      return;
    }

    setData((prev) => ({
      ...prev,
      extraActivities: (prev.extraActivities || []).map((activity) =>
        activity.id === editingId
          ? {
              ...activity,
              title: title.trim(),
              date,
              description: description.trim(),
              participants: selectedMembers,
              attendance: Object.fromEntries(
                selectedMembers
                  .filter((name) =>
                    Object.prototype.hasOwnProperty.call(
                      activity.attendance || {},
                      name
                    )
                  )
                  .map((name) => [
                    name,
                    activity.attendance[name]
                  ])
              )
            }
          : activity
      )
    }));

    setEditingId(null);
    setTitle('');
    setDate(new Date().toLocaleDateString('en-CA'));
    setDescription('');
    setSelectedMembers([]);

    alert('Đã cập nhật hoạt động thành công!');
  };
    const editActivity = (activity) => {
    setEditingId(activity.id);
    setTitle(activity.title || '');
    setDate(activity.date || '');
    setDescription(activity.description || '');
    setSelectedMembers(activity.participants || []);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };
  const updateAttendance = (activityId, name, status) => {
    setData((prev) => ({
      ...prev,
      extraActivities: (prev.extraActivities || []).map((activity) =>
        activity.id === activityId
          ? {
              ...activity,
              attendance: {
                ...(activity.attendance || {}),
                [name]: status
              }
            }
          : activity
      )
    }));
  };

  const deleteActivity = (activityId) => {
    if (!window.confirm('Bạn có chắc muốn xóa hoạt động này?')) {
      return;
    }

    setData((prev) => ({
      ...prev,
      extraActivities: (prev.extraActivities || []).filter(
        (activity) => activity.id !== activityId
      )
    }));
  };

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h3>Hoạt động bổ sung</h3>
          <p>
            Quản lý hoạt động ngoài lịch trực chính thức.
            Có mặt được tính phụ cấp 50.000 đồng/lượt.
          </p>
        </div>
      </div>

      <form
  onSubmit={editingId !== null ? saveActivity : createActivity}
        style={{
          display: 'grid',
          gap: 12,
          marginBottom: 20
        }}
      >
        <div>
          <label>Tên hoạt động</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Hỗ trợ sự kiện UEH"
            required
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label>Ngày tổ chức</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label>Mô tả hoạt động</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Nội dung, địa điểm, thời gian..."
            rows={3}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <b>Chọn thành viên tham gia ({selectedMembers.length})</b>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 6,
              marginTop: 10
            }}
          >
            {STUDENTS.map((name) => (
              <label
                key={name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: 8,
                  border: '1px solid #ddd',
                  borderRadius: 8
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedMembers.includes(name)}
                  onChange={() => toggleMember(name)}
                />
                {name}
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
  <button type="submit" className="primary">
    {editingId !== null ? 'Lưu thay đổi' : '+ Tạo hoạt động'}
  </button>

  {editingId !== null && (
    <button
      type="button"
      className="secondary"
      onClick={() => {
        setEditingId(null);
        setTitle('');
        setDate(new Date().toLocaleDateString('en-CA'));
        setDescription('');
        setSelectedMembers([]);
      }}
    >
      Hủy chỉnh sửa
    </button>
  )}
</div>
      </form>

      <hr />

      <h3>Danh sách hoạt động đã tạo</h3>

      {activities.length === 0 ? (
        <p className="empty">Chưa có hoạt động bổ sung nào.</p>
      ) : (
        activities.map((activity) => (
          <div
            key={activity.id}
            style={{
              border: '1px solid #ddd',
              borderRadius: 12,
              padding: 14,
              marginTop: 12
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap'
            }}>
              <div>
                <h3 style={{ margin: '0 0 6px' }}>
                  {activity.title}
                </h3>
                <b>Ngày: {activity.date}</b>
                {activity.description && (
                  <p>{activity.description}</p>
                )}
              </div>

                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => editActivity(activity)}
                >
                  Sửa hoạt động
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => deleteActivity(activity.id)}
                >
                  Xóa hoạt động
                </button>
              </div>
            </div>

            <p>
              Thành viên: {activity.participants.length}
              {' · '}
              Có mặt: {
                activity.participants.filter(
                  (name) => activity.attendance?.[name] === 'Có mặt'
                ).length
              }
              {' · '}
              Phụ cấp hiện tại: {
                activity.participants.filter(
                  (name) => activity.attendance?.[name] === 'Có mặt'
                ).length * 50000
              } VNĐ
            </p>

            {activity.participants.map((name) => (
              <div
                key={name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                  padding: '8px 0',
                  borderBottom: '1px solid #eee'
                }}
              >
                <span>{name}</span>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className={
                      activity.attendance?.[name] === 'Có mặt'
                        ? 'primary'
                        : 'secondary'
                    }
                    onClick={() =>
                      updateAttendance(activity.id, name, 'Có mặt')
                    }
                  >
                    Có mặt
                  </button>

                  <button
                    type="button"
                    className={
                      activity.attendance?.[name] === 'Vắng mặt'
                        ? 'primary'
                        : 'secondary'
                    }
                    onClick={() =>
                      updateAttendance(activity.id, name, 'Vắng mặt')
                    }
                  >
                    Vắng
                  </button>
                </div>

                <span>
                  {activity.attendance?.[name] || 'Chưa điểm danh'}
                </span>
              </div>
            ))}
          </div>
        ))
      )}
    </section>
  );
}
function StudentExtraActivities({ data, studentName }) {
  const activities = (data.extraActivities || [])
    .filter((activity) =>
      (activity.participants || []).includes(studentName)
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h3>Hoạt động bổ sung của tôi</h3>
          <p>
            Các hoạt động ngoài lịch trực chính thức mà bạn được chọn tham gia.
          </p>
        </div>
        <span className="tag">HOẠT ĐỘNG BỔ SUNG</span>
      </div>

      {activities.length === 0 ? (
        <p className="empty">
          Hiện chưa có hoạt động bổ sung nào dành cho bạn.
        </p>
      ) : (
        activities.map((activity) => {
          const status = activity.attendance?.[studentName];
          const allowance = status === 'Có mặt' ? 50000 : 0;

          return (
            <div
              key={activity.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: 12,
                padding: 14,
                marginTop: 12
              }}
            >
              <h3 style={{ margin: '0 0 8px' }}>
                {activity.title}
              </h3>

              <p>
                <b>Ngày tổ chức:</b> {activity.date}
              </p>

              {activity.description && (
                <p>{activity.description}</p>
              )}

              <p>
                <b>Trạng thái:</b>{' '}
                {status || 'Chưa được điểm danh'}
              </p>

              <p>
                <b>Phụ cấp hoạt động:</b>{' '}
                {allowance.toLocaleString('vi-VN')} VNĐ
              </p>
            </div>
          );
        })
      )}
    </section>
  );
}
function Stat({ icon, title, value }) {
  return (
    <div className="stat">
      <span>{icon}</span>
      <div>
        <small>{title}</small>
        <b>{value}</b>
      </div>
    </div>
  );
}

function AdminDays({
  days,
  data,
  toggleAssign,
  toggleClosedDay,
  toggleClosedShift
}) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const [day, setDay] = useState(
    () => days.includes(today) ? today : days[0]
  );
const [holidaySelectionMode, setHolidaySelectionMode] = useState(false);
const [selectedClosedDays, setSelectedClosedDays] = useState([]);
  const selectedDayRef = useRef(null);

  useEffect(() => {
    setDay(days.includes(today) ? today : days[0]);
  }, [days, today]);

  useEffect(() => {
    selectedDayRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    });
  }, [day, days]);

  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h3><Users /> Tổng hợp theo ngày và ca</h3>
          <p>
            Thuật toán tự động vẫn áp dụng giới hạn riêng. Giáo viên có thể tùy chỉnh giới tính và xếp một thành viên nhiều ca trong cùng ngày khi phân công thủ công.
          </p>
        </div>
      </div>

      
<div style={{
  margin: '16px 0',
  padding: 16,
  borderRadius: 16,
  background: 'rgba(8, 127, 140, 0.08)',
  border: '1px solid rgba(8, 127, 140, 0.25)'
}}>
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
    marginBottom: 12
  }}>
    <div>
      <b style={{ fontSize: 16 }}>Quản lý ngày nghỉ</b>
      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
        Chọn một hoặc nhiều ngày cần nghỉ trực
      </div>
    </div>

    <button
      type="button"
      onClick={() => {
        setHolidaySelectionMode(v => !v);
        setSelectedClosedDays([]);
      }}
      style={{
        padding: '10px 15px',
        borderRadius: 12,
        border: 'none',
        background: holidaySelectionMode ? '#64748b' : '#dc2626',
        color: '#fff',
        fontWeight: 800,
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(220,38,38,0.2)'
      }}
    >
      {holidaySelectionMode ? 'Hủy chế độ chọn' : '☀ Chọn nhiều ngày nghỉ'}
    </button>
  </div>

  {holidaySelectionMode && (
    <div style={{
      padding: 10,
      marginBottom: 12,
      borderRadius: 10,
      background: 'rgba(220,38,38,0.08)',
      color: '#dc2626',
      fontWeight: 600,
      fontSize: 13
    }}>
      Nhấn vào các ngày muốn đánh dấu nghỉ.
      Đã chọn {selectedClosedDays.length} ngày.
    </div>
  )}

  <div className="day-picker">
    {days.map((d) => {
      const isSelected = day === d;
      const isToday = d === today;
      const isClosed = (data.closedDays || []).includes(d);
      const isMarked = selectedClosedDays.includes(d);

      return (
        <button
          type="button"
          ref={isSelected && !holidaySelectionMode ? selectedDayRef : null}
          key={d}
          onClick={() => {
            if (holidaySelectionMode) {
              if (isClosed) return;

              setSelectedClosedDays(prev =>
                prev.includes(d)
                  ? prev.filter(x => x !== d)
                  : [...prev, d]
              );
            } else {
              setDay(d);
            }
          }}
          style={{
            position: 'relative',
            minWidth: 44,
            height: 46,
            borderRadius: 12,
            fontSize: isSelected ? 19 : 16,
            fontWeight: 800,
            background: isMarked
              ? '#dc2626'
              : isClosed
                ? '#fee2e2'
                : isSelected
                  ? '#087f8c'
                  : undefined,
            color: isMarked
              ? '#fff'
              : isClosed
                ? '#dc2626'
                : isSelected
                  ? '#fff'
                  : undefined,
            border: isMarked
              ? '2px solid #991b1b'
              : isClosed
                ? '2px solid #fca5a5'
                : isSelected
                  ? '2px solid #5eead4'
                  : '2px solid transparent',
            cursor: isClosed ? 'not-allowed' : 'pointer',
            opacity: isClosed ? 0.75 : 1,
            boxShadow: isMarked
              ? '0 0 12px rgba(220,38,38,0.4)'
              : isSelected
                ? '0 0 10px rgba(45,212,191,0.35)'
                : 'none'
          }}
          title={
            isClosed ? 'Ngày đã nghỉ' :
            isMarked ? 'Đang chọn nghỉ' :
            isToday ? 'Hôm nay' : d
          }
        ><div className=""></div>
          {Number(d.slice(-2))}
          {isSelected && (
  <span
    style={{
      position: 'absolute',
      bottom: 3,
      left: '50%',
      transform: 'translateX(-50%)',
      width: 6,
      height: 6,
      borderRadius: '50%',
      background: '#fbbf24',
      boxShadow: '0 0 6px rgba(251, 191, 36, 0.8)'
    }}
  />
)}
          {(isClosed || isMarked) && (
            <span style={{
              position: 'absolute',
              top: -5,
              right: -4,
              fontSize: 11
            }}>
              ✓
            </span>
          )}
        </button>
      );
    })}
  </div>

  {holidaySelectionMode && (
    <div style={{
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      marginTop: 14
    }}>
      <button
        type="button"
        disabled={selectedClosedDays.length === 0}
        onClick={async () => {
          const dates = [...selectedClosedDays];
          setHolidaySelectionMode(false);
          setSelectedClosedDays([]);

          for (const d of dates) {
            await toggleClosedDay(d);
          }
        }}
        style={{
          padding: '11px 16px',
          borderRadius: 11,
          border: 'none',
          background: '#dc2626',
          color: '#fff',
          fontWeight: 800,
          cursor: 'pointer',
          opacity: selectedClosedDays.length ? 1 : 0.5
        }}
      >
        Xác nhận ngày nghỉ ({selectedClosedDays.length})
      </button>

      <button
        type="button"
        onClick={() => setSelectedClosedDays([])}
        style={{
          padding: '11px 16px',
          borderRadius: 11,
          cursor: 'pointer'
        }}
      >
        Bỏ chọn tất cả
      </button>
    </div>
  )}

  {!holidaySelectionMode && (
    <div style={{ marginTop: 12 }}>
      {(data.closedDays || []).includes(day) ? (
        <button
          type="button"
          onClick={() => toggleClosedDay(day)}
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            border: '1px solid #16a34a',
            background: '#dcfce7',
            color: '#166534',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          ↩ Mở lại ngày {Number(day.slice(-2))}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => toggleClosedDay(day)}
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            border: 'none',
            background: '#dc2626',
            color: '#fff',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          ✕ Đánh dấu ngày {Number(day.slice(-2))} là ngày nghỉ
        </button>
      )}
    </div>
  )}
</div>
      <div className="shift-admin">
        {(isWeekend(day) ? ['Tối'] : SHIFTS).map((sh) => {
          const a = avail(data, day, sh);
          const picked = assigned(data, day, sh);

          const busyMembers = new Set(
            data.busy?.[day]?.[sh] || []
          );

          return (
            <div className="shiftbox" key={sh}>
              <div className="shiftbox-title">
  <b>Ca {sh}</b>

  <span>
    {picked.length}/2 được phân công
  </span>

  <button
    type="button"
    onClick={() => toggleClosedShift(day, sh)}
    style={{
      padding: '6px 10px',
      borderRadius: 8,
      border: 'none',
      background: (data.closedShifts?.[day] || []).includes(sh)
        ? '#dcfce7'
        : '#fee2e2',
      color: (data.closedShifts?.[day] || []).includes(sh)
        ? '#166534'
        : '#b91c1c',
      fontWeight: 700,
      cursor: 'pointer'
    }}
  >
    {(data.closedShifts?.[day] || []).includes(sh)
      ? '↩ Mở ca'
      : '✕ Cho nghỉ ca'}
  </button>
</div>
              <small className="subhead">
                THÀNH VIÊN ĐĂNG KÝ RẢNH
              </small>

              {a.length ? (
                a.map((name) => {
                  const isPicked = picked.includes(name);
                  const isMale = MALE_STUDENTS.includes(name);

                  const isBusy = busyMembers.has(name);

                  // Giáo viên được tự chọn giới tính và xếp cùng thành viên nhiều ca/ngày.
                  // Vẫn giữ các giới hạn: không báo bận và mỗi ca tối đa 2 thành viên.
                  const disabled =
                    !isPicked &&
                    (
                      isBusy ||
                      picked.length >= 2
                    );

                  return (
                    <button
                      className={
                        isPicked
                          ? 'person selected'
                          : 'person'
                      }
                      onClick={() => toggleAssign(day, sh, name)}
                      disabled={disabled}
                      key={name}
                    >
                      {name}
                      <b>{isPicked ? '✓' : '+'}</b>
                    </button>
                  );
                })
              ) : (
                <p className="empty">
                  Chưa có thành viên đăng ký.
                </p>
              )}

              <small className="subhead">
                ĐÃ PHÂN CÔNG
              </small>

              <div className="tags">
                {picked.length ? (
                  picked.map((name) => (
                    <span key={name}>
                      {name}
                      <button
                        onClick={() =>
                          toggleAssign(day, sh, name)
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))
                ) : (
                  <i>Chưa phân công</i>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
function StudentStats({ days, data }) {
  const stats = STUDENTS.map((name) => {
    let assignedCount = 0;
    let availableShifts = 0;
    let availableDays = 0;
    days.forEach((day) => {
      let hasAvailability = false;
      SHIFTS.forEach((shift) => {
        const availableStudents = data.availability?.[day]?.[shift] || [];
        const assignedStudents = data.assignments?.[day]?.[shift] || [];
        if (availableStudents.includes(name)) {
          availableShifts += 1;
          hasAvailability = true;
        }
        if (assignedStudents.includes(name)) {
          assignedCount += 1;
        }
      });
      if (hasAvailability) availableDays += 1;
    });
    const percent = availableShifts > 0
      ? (assignedCount / availableShifts) * 100
      : 0;
    return {
      name,
      assignedCount,
      availableShifts,
      availableDays,
      percent
    };
  });
  return (
    <section className="panel" style={{ marginTop: 20 }}>
      <div className="panel-title">
        <div>
          <h3>Thống kê phân công thành viên</h3>
          <p>
            Số ca được phân công so với số ca đã đăng ký rảnh trong tháng.
          </p>
        </div>
        <span className="tag">THỐNG KÊ</span>
      </div>
      <div style={{
        width: '100%',
        maxHeight: 230,
        overflowY: 'auto',
        overflowX: 'hidden',
        border: '1px solid #e5e7eb',
        borderRadius: 10
      }}>
        <table style={{
          width: '100%',
          tableLayout: 'fixed',
          borderCollapse: 'collapse',
          fontSize: 14
        }}>
          <thead style={{
            position: 'sticky',
            top: 0,
            zIndex: 1,
            background: '#f8fafc'
          }}>
            <tr>
              <th style={{ width: '27%', padding: 10, textAlign: 'left' }}>
                Thành viên
              </th>
              <th style={{ width: '15%', padding: 10, textAlign: 'left' }}>
                Được phân công
              </th>
              <th style={{ width: '16%', padding: 10, textAlign: 'left' }}>
                Buổi đăng ký rảnh
              </th>
              <th style={{ width: '17%', padding: 10, textAlign: 'left' }}>
                Ngày có buổi rảnh
              </th>
              <th style={{ width: '15%', padding: 10, textAlign: 'left' }}>
                Tỷ lệ phân công
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((student) => (
              <tr
                key={student.name}
                style={{ borderTop: '1px solid #e5e7eb' }}
              >
                <td style={{
                  padding: 10,
                  fontWeight: 600,
                  overflowWrap: 'anywhere'
                }}>
                  {student.name}
                </td>
                <td style={{ padding: 10 }}>{student.assignedCount}</td>
                <td style={{ padding: 10 }}>{student.availableShifts}</td>
                <td style={{ padding: 10 }}>{student.availableDays}</td>
                <td style={{ padding: 10, fontWeight: 600 }}>
                  {student.percent.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function Attendance({ days, data, setData }) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [selectedDay, setSelectedDay] = useState(
    () => days.includes(today) ? today : (days[0] || '')
  );
  const [selectedShift, setSelectedShift] = useState('Sáng');
  useEffect(() => {
    if (days.length) {
      setSelectedDay(days.includes(today) ? today : days[0]);
    } else {
      setSelectedDay('');
    }
  }, [days, today]);
  const students =
    data.assignments?.[selectedDay]?.[selectedShift] || [];
  const statuses = ['Có mặt', 'Vắng mặt'];
  const updateAttendance = (name, status) => {
    setData((previous) => {
      const next = structuredClone(previous);
      next.attendance ??= {};
      next.attendance[selectedDay] ??= {};
      next.attendance[selectedDay][selectedShift] ??= {};
      if (status) {
        next.attendance[selectedDay][selectedShift][name] = status;
      } else {
        delete next.attendance[selectedDay][selectedShift][name];
      }
      return next;
    });
  };
  const stats = STUDENTS.map((name) => {
    let assignedCount = 0;
    let present = 0;
    let absent = 0;
    days.forEach((day) => {
      SHIFTS.forEach((shift) => {
        const roster = data.assignments?.[day]?.[shift] || [];
        if (roster.includes(name)) {
          assignedCount += 1;
          const status = data.attendance?.[day]?.[shift]?.[name];
          if (status === 'Có mặt') present += 1;
          if (status === 'Vắng mặt') absent += 1;
        }
      });
    });
    const rate = assignedCount
      ? (present / assignedCount) * 100
      : 0;
    return { name, assignedCount, present, absent, rate };
  });
  return (
    <section className="panel" style={{ marginTop: 20 }}>
      <div className="panel-title">
        <div>
          <h3><ClipboardList /> Điểm danh thành viên</h3>
          <p>Chọn ngày và ca trực để ghi nhận tình trạng tham gia.</p>
        </div>
        <span className="tag">ĐIỂM DANH</span>
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', marginBottom: 8 }}>
          Chọn ngày trực
        </label>
        <select
          value={selectedDay}
          onChange={(event) => setSelectedDay(event.target.value)}
          disabled={!days.length}
          style={{
            padding: 10,
            borderRadius: 8,
            width: '100%'
          }}
        >
          {days.map((day) => (
            <option key={day} value={day}>
              {fmt(day)}
            </option>
          ))}
        </select>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', marginBottom: 8 }}>
          Chọn ca trực
        </label>
        <div style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap'
        }}>
          {SHIFTS.map((shift) => (
            <button
              type="button"
              key={shift}
              onClick={() => setSelectedShift(shift)}
              className={
                selectedShift === shift ? 'primary' : 'secondary'
              }
            >
              {shift}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4>Danh sách ca {selectedShift}</h4>
        {students.length ? (
          students.map((name) => (
            <div
              key={name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                padding: '12px 0',
                borderBottom: '1px solid #e5e7eb',
                flexWrap: 'wrap'
              }}
            >
              <b>{name}</b>
              <select
                value={
                  data.attendance?.[selectedDay]?.[selectedShift]?.[name] || ''
                }
                onChange={(event) =>
                  updateAttendance(name, event.target.value)
                }
                style={{
                  padding: 9,
                  borderRadius: 8,
                  minWidth: 160
                }}
              >
                <option value="">Chưa điểm danh</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          ))
        ) : (
          <div className="empty">
            Chưa có thành viên được phân công trong ca này.
          </div>
        )}
      </div>
      
      <div className="attendance-month">
        <h3 className="attendance-month-title">
          Điểm danh tháng
        </h3>

        <div className="attendance-month-table-wrap">
          <table className="attendance-month-table">
            <thead>
              <tr>
                <th style={{ width: '30%' }}>Thành viên</th>
                <th style={{ width: '17%' }}>Được phân công</th>
                <th style={{ width: '15%' }}>Có mặt</th>
                <th style={{ width: '15%' }}>Vắng mặt</th>
                <th style={{ width: '23%' }}>Tỷ lệ tham gia</th>
              </tr>
            </thead>

            <tbody>
              {stats.map((item) => (
                <tr key={item.name}>
                  <td className="attendance-member">
                    {item.name}
                  </td>
                  <td>{item.assignedCount}</td>
                  <td>{item.present}</td>
                  <td>{item.absent}</td>
                  <td className="attendance-rate">
                    {item.rate.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function StudentAttendance({ days, data, studentName }) {
  const rows = [];

  days.forEach((day) => {
    SHIFTS.forEach((shift) => {
      const roster = data.assignments?.[day]?.[shift] || [];

      if (roster.includes(studentName)) {
        const status =
          data.attendance?.[day]?.[shift]?.[studentName] || 'Chưa điểm danh';

        rows.push({ day, shift, status });
      }
    });
  });

  const assignedCount = rows.length;
  const present = rows.filter((r) => r.status === 'Có mặt').length;
  const absent = rows.filter((r) => r.status === 'Vắng mặt').length;
  const unchecked = assignedCount - present - absent;
  const checkedCount = present + absent;
  const rate = checkedCount > 0 ? (present / checkedCount) * 100 : 0;

  return (
    <section className="panel" style={{ marginTop: 20 }}>
      <div className="panel-title">
        <div>
          <h3>Điểm danh cá nhân</h3>
          <p>Kết quả điểm danh của riêng bạn trong tháng đang xem.</p>
        </div>
        <span className="tag">CÁ NHÂN</span>
      </div>

      <div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: 12,
  marginTop: 18
}}>
  {[
    {
      title: 'Ca được phân công',
      value: assignedCount,
      icon: '📋',
      bg: '#eff6ff',
      color: '#2563eb',
      border: '#bfdbfe'
    },
    {
      title: 'Có mặt',
      value: present,
      icon: '✓',
      bg: '#ecfdf5',
      color: '#059669',
      border: '#a7f3d0'
    },
    {
      title: 'Vắng mặt',
      value: absent,
      icon: '✕',
      bg: '#fef2f2',
      color: '#dc2626',
      border: '#fecaca'
    },
    {
      title: 'Chưa điểm danh',
      value: unchecked,
      icon: '⏳',
      bg: '#fff7ed',
      color: '#ea580c',
      border: '#fed7aa'
    }
  ].map((item) => (
    <div
      key={item.title}
      style={{
        background: item.bg,
        border: `1px solid ${item.border}`,
        borderRadius: 14,
        padding: '16px 14px',
        boxShadow: '0 3px 10px rgba(0,0,0,0.04)'
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <span style={{
          fontSize: 13,
          fontWeight: 700,
          color: item.color
        }}>
          {item.title}
        </span>
        <span style={{ fontSize: 20, color: item.color }}>
          {item.icon}
        </span>
      </div>
      <div style={{
        fontSize: 30,
        fontWeight: 900,
        color: item.color,
        marginTop: 8
      }}>
        {item.value}
      </div>
    </div>
  ))}
</div>
      <div style={{
  marginTop: 20,
  padding: 16,
  borderRadius: 14,
  background: '#f8fafc',
  border: '1px solid #e2e8f0'
}}>
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  }}>
    <b style={{ color: '#334155', fontSize: 15 }}>
      📊 Tỷ lệ tham gia
    </b>
    <strong style={{
      fontSize: 22,
      color: '#059669'
    }}>
      {rate.toFixed(1)}%
    </strong>
  </div>

  <div style={{
    height: 12,
    background: '#e2e8f0',
    borderRadius: 20,
    overflow: 'hidden'
  }}>
    <div style={{
      width: `${rate}%`,
      height: '100%',
      background: 'linear-gradient(90deg, #34d399, #059669)',
      borderRadius: 20,
      transition: 'width 0.4s ease'
    }} />
  </div>

  <p className="empty" style={{ marginTop: 9 }}>
    Tỷ lệ được tính trên các ca đã có kết quả điểm danh.
  </p>
</div>
      <h4 style={{ marginTop: 20 }}>Lịch sử điểm danh</h4>
      {rows.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 14
          }}>
            <thead>
              <tr>
                <th style={{ padding: 10, textAlign: 'left' }}>Ngày trực</th>
                <th style={{ padding: 10, textAlign: 'left' }}>Ca trực</th>
                <th style={{ padding: 10, textAlign: 'left' }}>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr
                  key={`${item.day}-${item.shift}`}
                  style={{ borderTop: '1px solid #e5e7eb' }}
                >
                  <td style={{ padding: 10 }}>{fmt(item.day)}</td>
                  <td style={{ padding: 10 }}>{item.shift}</td>
                  <td style={{ padding: 10 }}>
  <span style={{
    display: 'inline-block',
    padding: '6px 12px',
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 800,
    background:
      item.status === 'Có mặt'
        ? '#d1fae5'
        : item.status === 'Vắng mặt'
          ? '#fee2e2'
          : '#ffedd5',
    color:
      item.status === 'Có mặt'
        ? '#047857'
        : item.status === 'Vắng mặt'
          ? '#b91c1c'
          : '#c2410c'
  }}>
    {item.status === 'Có mặt' ? '✓ ' : item.status === 'Vắng mặt' ? '✕ ' : '⏳ '}
    {item.status}
  </span>
</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          Bạn chưa có ca trực nào được phân công trong tháng này.
        </p>
      )}
    </section>
  );
}
