import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import { analyzeRequest } from '../api/briefApi.js';
import { useBrief } from '../context/BriefContext.jsx';
import { SAMPLE_REQUEST } from '../data/sampleRequest.js';
const MIN_LENGTH = 15;
const MAX_LENGTH = 8000;
export default function CreateBriefPage() {
  const navigate=useNavigate(); const {request,setRequest,setBrief,addHistory}=useBrief();
  const [loading,setLoading]=useState(false); const [error,setError]=useState(''); const textareaRef=useRef(null);
  const length=request.length; const trimmedLength=request.trim().length; const overLimit=length>MAX_LENGTH;
  async function handleSubmit(event){event.preventDefault();if(loading)return;if(trimmedLength<MIN_LENGTH){setError(`Paste the client's message first. It needs at least ${MIN_LENGTH} characters.`);textareaRef.current?.focus();return;}if(overLimit){setError(`The message is ${length-MAX_LENGTH} characters over the ${MAX_LENGTH} limit. Shorten it and try again.`);textareaRef.current?.focus();return;}setError('');setLoading(true);try{const cleanRequest=request.trim();const brief=await analyzeRequest(cleanRequest);addHistory(cleanRequest,brief);navigate('/results');}catch(err){setError(err.message||'The analysis failed. Try again.');}finally{setLoading(false);}}
  function handleClear(){setRequest('');setBrief(null);setError('');textareaRef.current?.focus();}
  function handleUseSample(){setRequest(SAMPLE_REQUEST);setError('');textareaRef.current?.focus();}
  return <section className="workspace-page create-page"><div className="eyebrow">✧ NEW PROJECT ANALYSIS</div><h1 className="page-title">Start with the request you received</h1><p className="lede">Paste the original email or chat message. BriefReady will identify facts, ambiguity, and unanswered decisions.</p>
    <div className="create-layout"><form className="create__form surface-card" onSubmit={handleSubmit} noValidate><div className="form-card-heading"><div><h2>Paste Your Client’s Project Request</h2><p>Keep the original wording for accurate evidence.</p></div><button type="button" className="sample-button" onClick={handleUseSample} disabled={loading}>✧ Try Sample Request</button></div>
      <label className="visually-hidden" htmlFor="client-request">Client request</label><textarea id="client-request" ref={textareaRef} className="field__textarea" placeholder="Example: Build a modern e-commerce website quickly. It should have product listings and payment options..." value={request} onChange={event=>setRequest(event.target.value)} disabled={loading} rows={12} aria-describedby={error?'create-error create-count':'create-count'} aria-invalid={error?'true':'false'}/>
      <div className="field__meta"><button type="button" className="link-button" onClick={handleClear} disabled={loading||(length===0&&!error)}>♧ &nbsp; Clear</button><span id="create-count" className={overLimit?'field__count field__count--over':'field__count'}>{length.toLocaleString()} / {MAX_LENGTH.toLocaleString()} characters</span></div>
      {error&&<ErrorNotice id="create-error" title="Could not analyze the request">{error}</ErrorNotice>}
      <div className="form-card-bottom"><p>♙ &nbsp; Your project request is analyzed to generate a structured brief. Avoid submitting passwords or unnecessary sensitive information.</p><button type="submit" className="button button--primary button--large" disabled={loading}>{loading?'Analyzing...':'✧  Analyse Request  →'}</button></div><p className="create__status" role="status" aria-live="polite">{loading?'Analyzing the request. This usually takes 5 to 15 seconds.':''}</p>
    </form><aside className="create-aside"><section className="surface-card next-card"><h2>What happens next</h2><div><b>01</b><span><strong>Requirements are classified</strong><small>Confirmed, unclear, and missing stay separate.</small></span></div><div><b>02</b><span><strong>Evidence is verified</strong><small>Invalid quotes are rejected, not repaired with guesses.</small></span></div><div><b>03</b><span><strong>You stay in control</strong><small>Edit the brief, checklist, and client questions.</small></span></div></section><section className="no-fabrication"><strong>✓ &nbsp; No fabricated success</strong><p>If the AI response fails validation, you’ll see a clear error and can retry.</p></section></aside></div>
  </section>;
}
