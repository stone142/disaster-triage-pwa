import React, { useState, useEffect } from 'react';
import './App.css';

const AREAS = ['赤', '黄', '緑', '黒'];

const App = () => {
  const [mode, setMode] = useState('input'); // 'input' or 'headquarters'
  const [selectedArea, setSelectedArea] = useState('赤');
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('updated'); // 'updated', 'name', 'triageNum'
  
  const [formData, setFormData] = useState({
    triageNum: '',
    name: '',
    patientId: '',
    gender: '',
    age: '',
    area: '赤',
    injury: '',
    treatment: ''
  });

  const [errors, setErrors] = useState({});
  const [duplicateWarning, setDuplicateWarning] = useState(null);

  // LocalStorageからデータ読み込み
  useEffect(() => {
    const saved = localStorage.getItem('triagePatients');
    if (saved) {
      setPatients(JSON.parse(saved));
    }
  }, []);

  // データ保存
  useEffect(() => {
    if (patients.length > 0) {
      localStorage.setItem('triagePatients', JSON.stringify(patients));
    }
  }, [patients]);

  // 相対時間表示
  const getRelativeTime = (timestamp) => {
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000 / 60);
    if (diff < 1) return 'たった今';
    if (diff < 60) return `${diff}分前`;
    if (diff < 1440) return `${Math.floor(diff / 60)}時間前`;
    return `${Math.floor(diff / 1440)}日前`;
  };

  // トリアージ番号を3桁ゼロ埋め
  const formatTriageNum = (num) => {
    return String(num).padStart(3, '0');
  };

  // バリデーション
  const validate = () => {
    const newErrors = {};
    if (!formData.triageNum) newErrors.triageNum = true;
    if (!formData.name) newErrors.name = true;
    if (!formData.patientId) newErrors.patientId = true;
    if (!formData.gender) newErrors.gender = true;
    if (!formData.age) newErrors.age = true;
    if (!formData.area) newErrors.area = true;
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 重複チェック
  const checkDuplicate = () => {
    const formattedTriageNum = formatTriageNum(formData.triageNum);
    const duplicate = patients.find(
      p => p.patientId === formData.patientId || p.triageNum === formattedTriageNum
    );
    return duplicate;
  };

  // フォーム送信
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validate()) {
      alert('必須項目を入力してください');
      return;
    }

    const duplicate = checkDuplicate();
    
    if (duplicate && !duplicateWarning) {
      setDuplicateWarning(duplicate);
      return;
    }

    const now = Date.now();
    const formattedTriageNum = formatTriageNum(formData.triageNum);
    
    const newPatient = {
      ...formData,
      triageNum: formattedTriageNum,
      id: duplicate ? duplicate.id : Date.now(),
      createdAt: duplicate ? duplicate.createdAt : now,
      updatedAt: now
    };

    if (duplicate) {
      setPatients(patients.map(p => p.id === duplicate.id ? newPatient : p));
    } else {
      setPatients([...patients, newPatient]);
    }

    // フォームリセット
    setFormData({
      triageNum: '',
      name: '',
      patientId: '',
      gender: '',
      age: '',
      area: selectedArea,
      injury: '',
      treatment: ''
    });
    setErrors({});
    setDuplicateWarning(null);
    alert(duplicate ? '更新しました' : '登録しました');
  };

  // CSVエクスポート
  const exportCSV = () => {
    const headers = ['トリアージ番号', '氏名', '患者ID', '性別', '年齢', 'エリア', '傷病名', '処置状況', '登録日時', '更新日時'];
    const rows = patients.map(p => [
      p.triageNum,
      p.name,
      p.patientId,
      p.gender,
      p.age,
      p.area,
      p.injury,
      p.treatment,
      new Date(p.createdAt).toLocaleString('ja-JP'),
      new Date(p.updatedAt).toLocaleString('ja-JP')
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
    const blob = new Blob([bom, csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `傷病者リスト_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // フィルタリング・ソート
  const getFilteredPatients = () => {
    let filtered = patients;

    // 検索フィルタ
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.name.includes(searchTerm) || 
        p.patientId.includes(searchTerm) ||
        p.triageNum.includes(searchTerm)
      );
    }

    // 本部モードではエリアフィルタなし
    if (mode === 'input') {
      filtered = filtered.filter(p => p.area === selectedArea);
    }

    // ソート
    filtered.sort((a, b) => {
      if (sortBy === 'updated') return b.updatedAt - a.updatedAt;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ja');
      if (sortBy === 'triageNum') return a.triageNum.localeCompare(b.triageNum);
      return 0;
    });

    return filtered;
  };

  // エリア別統計
  const getStats = () => {
    return AREAS.map(area => ({
      area,
      count: patients.filter(p => p.area === area).length
    }));
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🚑 災害時トリアージ管理システム</h1>
        <div className="mode-switch">
          <button 
            className={mode === 'input' ? 'active' : ''} 
            onClick={() => setMode('input')}
          >
            入力モード
          </button>
          <button 
            className={mode === 'headquarters' ? 'active' : ''} 
            onClick={() => setMode('headquarters')}
          >
            本部モード
          </button>
        </div>
      </header>

      <main className="main">
        {mode === 'input' ? (
          <div className="input-mode">
            <div className="area-selector">
              <label>現在のエリア:</label>
              <select 
                value={selectedArea} 
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setFormData({...formData, area: e.target.value});
                }}
                className="area-select"
              >
                {AREAS.map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>

            <form onSubmit={handleSubmit} className="patient-form">
              <h2>傷病者情報入力</h2>
              
              {duplicateWarning && (
                <div className="warning-box">
                  <p>⚠️ 患者ID「{duplicateWarning.patientId}」またはトリアージ番号「{duplicateWarning.triageNum}」は既に登録されています。</p>
                  <p>上書きしますか?</p>
                  <div className="warning-actions">
                    <button type="button" onClick={() => setDuplicateWarning(null)}>
                      キャンセル
                    </button>
                    <button type="submit" className="btn-danger">
                      上書き保存
                    </button>
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label>トリアージ番号 *</label>
                  <input
                    type="text"
                    value={formData.triageNum}
                    onChange={(e) => setFormData({...formData, triageNum: e.target.value})}
                    className={errors.triageNum ? 'error' : ''}
                    placeholder="例: 1 → 001"
                  />
                  <small>数字を入力すると自動で3桁ゼロ埋めされます</small>
                </div>

                <div className="form-group">
                  <label>氏名 *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className={errors.name ? 'error' : ''}
                  />
                </div>

                <div className="form-group">
                  <label>患者ID *</label>
                  <input
                    type="text"
                    value={formData.patientId}
                    onChange={(e) => setFormData({...formData, patientId: e.target.value})}
                    className={errors.patientId ? 'error' : ''}
                  />
                </div>

                <div className="form-group">
                  <label>性別 *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                    className={errors.gender ? 'error' : ''}
                  >
                    <option value="">選択してください</option>
                    <option value="男性">男性</option>
                    <option value="女性">女性</option>
                    <option value="その他">その他</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>年齢 *</label>
                  <input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({...formData, age: e.target.value})}
                    className={errors.age ? 'error' : ''}
                  />
                </div>

                <div className="form-group">
                  <label>エリア *</label>
                  <select
                    value={formData.area}
                    onChange={(e) => setFormData({...formData, area: e.target.value})}
                    className={errors.area ? 'error' : ''}
                  >
                    {AREAS.map(area => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>傷病名</label>
                  <input
                    type="text"
                    value={formData.injury}
                    onChange={(e) => setFormData({...formData, injury: e.target.value})}
                  />
                </div>

                <div className="form-group full-width">
                  <label>処置状況</label>
                  <textarea
                    value={formData.treatment}
                    onChange={(e) => setFormData({...formData, treatment: e.target.value})}
                    rows="3"
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary">
                {duplicateWarning ? '上書き保存' : '登録'}
              </button>
            </form>

            <div className="patient-list">
              <h3
