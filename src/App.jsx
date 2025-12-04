import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [activeTab, setActiveTab] = useState('check');
  const [students, setStudents] = useState([]); // DB 전체 명단
  const [inputText, setInputText] = useState(""); // 입력 텍스트
  
  // 결과 상태값
  const [missingStudents, setMissingStudents] = useState([]); // 미응답자 (빨간색)
  const [presentStudents, setPresentStudents] = useState([]); // 출석자 (초록색)
  
  const [newStudentName, setNewStudentName] = useState(""); 

  // 초기 데이터 로드
  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('name', { ascending: true });

    if (error) console.error('Error fetching students:', error);
    else setStudents(data);
  };

  const handleAddStudent = async () => {
    if (!newStudentName.trim()) return;
    if (students.some(s => s.name === newStudentName.trim())) {
      alert("이미 존재하는 이름입니다.");
      return;
    }
    const { data, error } = await supabase
      .from('students')
      .insert([{ name: newStudentName.trim() }])
      .select();

    if (error) {
      alert("추가 실패!");
    } else {
      setStudents([...students, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
      setNewStudentName("");
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm("정말 삭제하시겠습니까?")) return;
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (!error) {
      setStudents(students.filter(student => student.id !== id));
    }
  };

  // === 핵심 수정 로직 ===
  const handleCheck = () => {
    if (!inputText) return;

    // 1. "불참" 키워드 기준으로 텍스트 앞뒤로 자르기
    const splitIndex = inputText.indexOf("불참");
    
    let attendText = ""; // 참여 텍스트 부분
    let absentText = ""; // 불참 텍스트 부분

    if (splitIndex !== -1) {
      // "불참"이 있으면 그 앞부분은 참여, 뒷부분은 불참으로 간주
      attendText = inputText.substring(0, splitIndex);
      absentText = inputText.substring(splitIndex);
    } else {
      // "불참"이란 단어가 없으면 전체를 참여로 간주
      attendText = inputText;
    }

    // 이름 추출 헬퍼 함수
    const extractNames = (text) => {
      // 괄호와 괄호 안의 내용 제거 (예: 박민주(튀르키예) -> 박민주)
      const clean = text.replace(/\(.*?\)/g, ""); 
      return clean.split(/[,\n:\s]+/)
        .map(s => s.trim())
        .filter(s => s.length >= 2 && !/[0-9]/.test(s));
    };

    // 2. 명단 추출
    const attendingNames = extractNames(attendText); // "참여" 섹션 명단
    const absentNames = extractNames(absentText);    // "불참" 섹션 명단
    
    // 언급된 모든 사람 (참여 + 불참) -> 이들은 "미응답자"에서 제외됨
    const allRespondedNames = [...attendingNames, ...absentNames];

    const studentNames = students.map(s => s.name);
    
    // 3. 분류 (DB 명단과 비교)
    
    // 미응답자 (빨간색): 전체 명단 중 언급조차 안 된 사람
    const missing = studentNames.filter(name => !allRespondedNames.includes(name));
    
    // 출석자 (초록색): DB 명단 중 "참여" 섹션에 있는 사람만! ("불참" 섹션 사람은 제외됨)
    const present = studentNames.filter(name => attendingNames.includes(name));
    
    setMissingStudents(missing);
    setPresentStudents(present); 
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', fontFamily: 'sans-serif', minHeight: '100vh', backgroundColor: '#f9fafb', paddingBottom: '50px' }}>
      {/* 탭 버튼 */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', backgroundColor: 'white', position: 'sticky', top: 0, zIndex: 10 }}>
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
            <textarea
              placeholder="카톡방 내용을 붙여넣으세요..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '14px', boxSizing: 'border-box' }}
            />
            
            <button 
              onClick={handleCheck}
              style={{ width: '100%', padding: '12px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', marginTop: '10px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              분석하기
            </button>

            {/* 1. 미응답자 (결석자) 섹션 */}
            {missingStudents.length > 0 && (
              <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#fee2e2', borderRadius: '12px', border: '1px solid #fca5a5' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#b91c1c', fontSize: '16px' }}>🚨 미응답 인원 ({missingStudents.length}명)</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {missingStudents.map(name => (
                    <span key={name} style={{ backgroundColor: 'white', padding: '4px 8px', borderRadius: '15px', fontSize: '13px', fontWeight: 'bold', color: '#b91c1c', border: '1px solid #fecaca' }}>
                      {name}
                    </span>
                  ))}
                </div>
                <button 
                  onClick={() => navigator.clipboard.writeText(missingStudents.join(', '))}
                  style={{ marginTop: '10px', padding: '6px 10px', backgroundColor: 'white', border: '1px solid #b91c1c', borderRadius: '4px', color: '#b91c1c', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  명단 복사
                </button>
              </div>
            )}

            {/* 2. 출석 확인된 인원 섹션 (빈 체크박스 테이블) */}
            {presentStudents.length > 0 && (
              <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#ecfdf5', borderRadius: '12px', border: '1px solid #6ee7b7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, color: '#047857', fontSize: '16px' }}>✅ 출석 명단 ({presentStudents.length}명)</h3>
                </div>
                
                {/* 3열 그리드 레이아웃 */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(3, 1fr)', 
                  gap: '8px', 
                  fontSize: '13px' 
                }}>
                  {presentStudents.map(name => (
                    <label key={name} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '5px', 
                      backgroundColor: 'white', 
                      padding: '8px 5px', 
                      borderRadius: '6px', 
                      border: '1px solid #d1fae5',
                      cursor: 'pointer'
                    }}>
                      <input type="checkbox" style={{ accentColor: '#059669', width: '16px', height: '16px' }} />
                      <span style={{ color: '#374151', fontWeight: '500' }}>{name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            
            {/* 결과 없음 메시지 */}
            {inputText && missingStudents.length === 0 && presentStudents.length === 0 && (
              <div style={{ marginTop: '20px', textAlign: 'center', color: '#6b7280' }}>
                분석 결과가 없습니다.
              </div>
            )}

             {/* 전원 출석 메시지 */}
             {inputText && missingStudents.length === 0 && presentStudents.length > 0 && (
              <div style={{ marginTop: '10px', textAlign: 'center', color: '#059669', fontWeight: 'bold' }}>
                🎉 전원 확인 완료!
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
                placeholder="이름 입력" 
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddStudent()}
                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }}
              />
              <button onClick={handleAddStudent} style={{ padding: '0 20px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>추가</button>
            </div>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {students.map((student) => (
                <li key={student.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #eee' }}>
                  <span>{student.name}</span>
                  <button onClick={() => handleDeleteStudent(student.id)} style={{ color: 'red', border: 'none', background: 'none' }}>삭제</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;