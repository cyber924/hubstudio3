'use client';
import {Download} from 'lucide-react';
export default function PrintButton(){return <button type="button" className="outlined" title="인쇄 창에서 PDF로 저장을 선택하세요" aria-label="인쇄 창을 열어 PDF로 저장" onClick={()=>window.print()}><Download size={16} aria-hidden="true"/>PDF 저장</button>;}
