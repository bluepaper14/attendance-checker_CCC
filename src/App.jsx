import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [activeTab, setActiveTab] = useState('check'); // 'check' or 'manage'
  const [students, setStudents] = useState([]); // DB에서 가져온 학생 리스트 {id, name}
  const [inputText, setInputText] = useState(""); // 붙여넣기 텍스트
  const [missingStudents, setMissingStudents] = useState([]); // 결석자 결과
  
  const [newStudentName, setNewStudentName] = useState(""); // 새로 추가할 학생 이름

  // 초기 데이터 로드
  useEffect(() => {
    fetchStudents();
  }, []);

  // 학생 명단 불러오기
  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('name', { ascending: true }); // 가나다순 정렬

    if (error) console.error('Error fetching students:', error);
    else setStudents(data);
  };

  // 학생 추가 함수
  const handleAddStudent = async () => {
    if (!newStudentName.trim()) return;
    
    // 이미 있는 이름인지 확인 (중복 방지)
    if (students.some(s => s.name === newStudentName.trim())) {
      alert("이미 존재하는 이름입니다.");
      return;
    }

    const { data, error } = await supabase
      .from('students')
      .insert([{ name: newStudentName.trim() }])
      .select();

    if (error) {
      console.error('Error adding student:', error);
      alert("추가 실패!");
    } else {
      setStudents([...students, data[0]]); // 화면에 즉시 반영
      setNewStudentName(""); // 입력창 비우기
    }
  };

  // 학생 삭제 함수
  const handleDeleteStudent = async (id) => {
    if (!window.confirm("정말 삭제하시겠습니까?")) return;

    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting student:', error);
      alert("삭제 실패!");
    } else {
      setStudents(students.filter(student => student.id !== id)); // 화면에서 제거
    }
  };

  // 결석자 확인 로직
  const handleCheck = () => {
    if (!inputText) return;

    // 1. 텍스트 정제 (괄호 제거 및 특수문자 기준 쪼개기)
    let cleanText = inputText.replace(/\(.*?\)/g, ""); // 괄호 내용 제거
    const rawList = cleanText.split(/[,\n:\s]+/); // 콤마, 엔터, 콜론, 공백으로 쪼개기

    // 2. 입력된 명단 추출
    const mentionedNames = rawList
      .map(str => str.trim())
      .filter(str => str.length >= 2 && !/[0-9]/.test(str)); // 2글자 이상, 숫자 제외

    // 3. DB 명단과 비교 (차집합)
    // DB 명단(객체 배열)에서 이름만 뽑아서 비교
    const studentNames = students.map(s => s.name);
    const missing = studentNames.filter(name => !mentionedNames.includes(name));
    
    setMissingStudents(missing);
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', fontFamily: 'sans-serif', minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      {/* 상단 탭 버튼 */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', backgroundColor: 'white' }}>
        <button 
          onClick={() => setActiveTab('check')}
          style={{ flex: 1, padding: '15px', border: 'none', background: activeTab === 'check' ? '#3b82f6' : 'white', color: activeTab === 'check' ? 'white' : '#6b7280', fontWeight: 'bold', fontSize: '16px' }}
        >
          ✅ 출석 확인
        </button>
        <button 
          onClick={() => setActiveTab('manage')}
          style={{ flex: 1, padding: '15px', border: 'none', background: activeTab === 'manage' ? '#3b82f6' : 'white', color: activeTab === 'manage' ? 'white' : '#6b7280', fontWeight: 'bold', fontSize: '16px' }}
        >
          ⚙️ 명단 관리
        </button>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* === 탭 1: 출석 확인 모드 === */}
        {activeTab === 'check' && (
          <div>
            <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>📢 카톡 명단 붙여넣기</h2>
            <textarea
              placeholder="카톡방 투표/참여 명단을 복사해서 여기에 붙여넣으세요."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{ width: '100%', height: '150px', padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '14px', boxSizing: 'border-box' }}
            />
            
            <button 
              onClick={handleCheck}
              style={{ width: '100%', padding: '15px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', marginTop: '15px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              결석자(미응답자) 찾기
            </button>

            {/* 결과 표시 화면 */}
            {missingStudents.length > 0 ? (
              <div style={{ marginTop: '20px', padding: '20px', backgroundColor: '#fee2e2', borderRadius: '12px', color: '#b91c1c' }}>
                <h3 style={{ margin: '0 0 10px 0' }}>🚨 미응답 인원 ({missingStudents.length}명)</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {missingStudents.map(name => (
                    <span key={name} style={{ backgroundColor: 'white', padding: '5px 10px', borderRadius: '20px', fontSize: '14px', fontWeight: 'bold', border: '1px solid #fca5a5' }}>
                      {name}
                    </span>
                  ))}
                </div>
                <button 
                  onClick={() => navigator.clipboard.writeText(missingStudents.join(', '))}
                  style={{ marginTop: '15px', padding: '8px 12px', backgroundColor: 'white', border: '1px solid #b91c1c', borderRadius: '6px', color: '#b91c1c', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  명단 복사하기
                </button>
              </div>
            ) : (
              inputText && <div style={{ marginTop: '20px', textAlign: 'center', color: '#059669', fontWeight: 'bold', padding: '20px', backgroundColor: '#d1fae5', borderRadius: '12px' }}>
                모든 인원이 확인되었습니다! 🎉
              </div>
            )}
          </div>
        )}

        {/* === 탭 2: 명단 관리 모드 === */}
        {activeTab === 'manage' && (
          <div>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <input 
                type="text" 
                placeholder="이름 입력 (예: 홍길동)" 
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddStudent()}
                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }}
              />
              <button 
                onClick={handleAddStudent}
                style={{ padding: '0 20px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                추가
              </button>
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
              <div style={{ padding: '15px', borderBottom: '1px solid #eee', fontWeight: 'bold', color: '#374151' }}>
                전체 인원: {students.length}명
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {students.map((student) => (
                  <li key={student.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', borderBottom: '1px solid #f3f4f6' }}>
                    <span style={{ fontSize: '16px', color: '#1f2937' }}>{student.name}</span>
                    <button 
                      onClick={() => handleDeleteStudent(student.id)}
                      style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 10px', fontSize: '12px', cursor: 'pointer' }}
                    >
                      삭제
                    </button>
                  </li>
                ))}
              </ul>
              {students.length === 0 && (
                <div style={{ padding: '30px', textAlign: 'center', color: '#9ca3af' }}>
                  등록된 학생이 없습니다.<br/>이름을 추가해주세요.
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;