import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBrief } from '../context/BriefContext.jsx';

const links = [{to:'/',label:'Dashboard',icon:'▦',end:true},{to:'/create',label:'New Analysis',icon:'+'},{to:'/how-it-works',label:'How It Works',icon:'ⓘ'}];
export default function Header() {
  const { user, loading, logout } = useAuth();
  const { history, openHistory, deleteHistoryItem, renameHistoryItem, togglePinHistoryItem } = useBrief();
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeHistoryMenu, setActiveHistoryMenu] = useState(null);
  const [historyDialog, setHistoryDialog] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('briefready.theme') || 'light');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('briefready.theme', theme);
  }, [theme]);
  function toggleTheme() { setTheme(current => current === 'light' ? 'dark' : 'light'); }
  const navigate = useNavigate();
  async function handleLogout() {
    setProfileOpen(false);
    try { await logout(); } finally { navigate('/login', { replace: true }); }
  }
  function selectHistory(item) { setActiveHistoryMenu(null); openHistory(item); navigate('/results'); }
  function openHistoryDialog(action, item) {
    setHistoryDialog({ action, item });
    if (action === 'rename') setRenameValue(item.title || '');
    setActiveHistoryMenu(null);
  }
  function closeHistoryDialog() { setHistoryDialog(null); }
  function confirmHistoryAction() {
    if (!historyDialog) return;
    const { action, item } = historyDialog;
    if (action === 'rename') {
      const title = renameValue.trim();
      if (title) renameHistoryItem(item.id, title);
    } else if (action === 'delete') {
      deleteHistoryItem(item.id);
    } else if (action === 'pin' || action === 'unpin') {
      togglePinHistoryItem(item.id);
    }
    setHistoryDialog(null);
  }
  function toggleHistoryMenu(event, item) {
    if (activeHistoryMenu?.id === item.id) { setActiveHistoryMenu(null); return; }
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 142;
    const menuHeight = 126;
    const left = Math.min(rect.right + 8, window.innerWidth - menuWidth - 12);
    const top = Math.max(12, Math.min(rect.top + rect.height / 2 - menuHeight / 2, window.innerHeight - menuHeight - 12));
    setActiveHistoryMenu({ id: item.id, top, left });
  }
  const sortedHistory = [...history].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return <aside className="sidebar">
    <div className="sidebar__brand"><Logo/></div>
    <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}><span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span><span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span></button>
    <nav className="sidebar__nav" aria-label="Main navigation">
      {links.map(link=><NavLink key={link.to} to={link.to} end={link.end} className={({isActive})=>`sidebar__link${isActive?' is-active':''}`}><span className="sidebar__icon">{link.icon}</span>{link.label}</NavLink>)}
    </nav>
    {user && <section className="sidebar-history" aria-label="Previous analyses">
      <div className="sidebar-history__heading">YOUR HISTORY</div>
      {history.length === 0 ? <p className="sidebar-history__empty">Your previous analyses will appear here.</p> : <div className="sidebar-history__list">
        {sortedHistory.map(item => <div className={`sidebar-history__row${item.pinned ? ' is-pinned' : ''}`} key={item.id}>
          <button type="button" className="sidebar-history__item" title={item.title} onClick={() => selectHistory(item)}>
            {item.pinned && <span className="sidebar-history__pin" aria-label="Pinned">◆</span>}{item.title}
          </button>
          <button type="button" className="sidebar-history__more" aria-label={`Actions for ${item.title}`} aria-expanded={activeHistoryMenu?.id === item.id} onClick={(event) => toggleHistoryMenu(event, item)}>⋯</button>
        </div>)}
      </div>}
    </section>}
    <div className="sidebar__privacy">
      {loading ? <p>Checking account…</p> : user ? <div className="profile-menu-wrap">
        {profileOpen && <button className="profile-menu-backdrop" aria-label="Close profile menu" onClick={() => setProfileOpen(false)} />}
        {profileOpen && <div className="profile-menu" role="menu">
          <NavLink to="/settings" role="menuitem" onClick={() => setProfileOpen(false)}>⚙ &nbsp; Settings</NavLink>
          <button type="button" role="menuitem" onClick={handleLogout}>↗ &nbsp; Log out</button>
        </div>}
        <button type="button" className="profile-trigger" aria-expanded={profileOpen} onClick={() => setProfileOpen(value => !value)}>
          <span className="account-avatar">{user.name?.slice(0,1).toUpperCase()}</span>
          <span className="profile-trigger__text"><strong>{user.name}</strong><small>{user.email}</small></span>
          <span className="profile-trigger__chevron">⌃</span>
        </button>
      </div> : <>
        <span>♢</span><strong>Your workspace</strong><p>Log in or create an account to analyse project requests.</p>
        <div className="sidebar-auth-actions"><NavLink to="/login">Log in</NavLink><NavLink to="/signup">Sign up</NavLink></div>
      </>}
    </div>
    {activeHistoryMenu && createPortal(<>
      <button className="history-menu-dismiss" aria-label="Close history menu" onClick={() => setActiveHistoryMenu(null)} />
      <div className="history-item-menu history-item-menu--floating" role="menu" style={{ top: activeHistoryMenu.top, left: activeHistoryMenu.left }}>
        {(() => { const item = history.find(entry => entry.id === activeHistoryMenu.id); if (!item) return null; return <>
          <button type="button" role="menuitem" onClick={() => openHistoryDialog(item.pinned ? 'unpin' : 'pin', item)}>{item.pinned ? 'Unpin' : 'Pin'}</button>
          <button type="button" role="menuitem" onClick={() => openHistoryDialog('rename', item)}>Rename</button>
          <button type="button" role="menuitem" className="is-danger" onClick={() => openHistoryDialog('delete', item)}>Delete</button>
        </>; })()}
      </div>
    </>, document.body)}
    {historyDialog && createPortal(<div className="briefready-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeHistoryDialog(); }}>
      <section className="briefready-modal" role="dialog" aria-modal="true" aria-labelledby="history-dialog-title">
        <div className="briefready-modal__icon">{historyDialog.action === 'delete' ? '⌫' : historyDialog.action === 'rename' ? '✎' : '◆'}</div>
        <h2 id="history-dialog-title">{historyDialog.action === 'rename' ? 'Rename analysis' : historyDialog.action === 'delete' ? 'Delete analysis?' : historyDialog.action === 'pin' ? 'Pin this analysis?' : 'Unpin this analysis?'}</h2>
        <p>{historyDialog.action === 'rename' ? 'Choose a name that helps you find this analysis later.' : historyDialog.action === 'delete' ? `“${historyDialog.item.title}” will be removed from your history.` : historyDialog.action === 'pin' ? 'This analysis will stay at the top of your history.' : 'This analysis will return to its normal position in history.'}</p>
        {historyDialog.action === 'rename' && <input className="briefready-modal__input" autoFocus maxLength={100} value={renameValue} onChange={event => setRenameValue(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && renameValue.trim()) confirmHistoryAction(); if (event.key === 'Escape') closeHistoryDialog(); }} />}
        <div className="briefready-modal__actions">
          <button type="button" className="briefready-modal__cancel" onClick={closeHistoryDialog}>Cancel</button>
          <button type="button" className={`briefready-modal__confirm${historyDialog.action === 'delete' ? ' is-danger' : ''}`} disabled={historyDialog.action === 'rename' && !renameValue.trim()} onClick={confirmHistoryAction}>{historyDialog.action === 'rename' ? 'Save changes' : historyDialog.action === 'delete' ? 'Delete' : historyDialog.action === 'pin' ? 'Pin analysis' : 'Unpin analysis'}</button>
        </div>
      </section>
    </div>, document.body)}
  </aside>;
}
