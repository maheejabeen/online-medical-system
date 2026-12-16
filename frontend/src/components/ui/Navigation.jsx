// Tabs, Accordion, Pagination, Breadcrumbs, PageHeader
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { useDocumentTitle } from '../../hooks/index.js';

// tabs: [{ id, label, count? }]
export function Tabs({ tabs, active, onChange, label = 'Sections' }) {
  const onKeyDown = (event, index) => {
    // Arrow keys move between tabs (ARIA tabs pattern)
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    const dir = event.key === 'ArrowRight' ? 1 : -1;
    const next = tabs[(index + dir + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          id={`tab-${tab.id}`}
          type="button"
          role="tab"
          className="tab"
          aria-selected={active === tab.id}
          tabIndex={active === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={(e) => onKeyDown(e, index)}
        >
          {tab.icon && <tab.icon size={16} aria-hidden="true" />}
          {tab.label}
          {tab.count !== undefined && <span className="tab__count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

// items: [{ question, answer }]
export function Accordion({ items, defaultOpen = 0 }) {
  const [openIndex, setOpenIndex] = useState(defaultOpen);
  const baseId = useId();
  return (
    <div className="accordion">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const panelId = `${baseId}-panel-${index}`;
        return (
          <div className="accordion__item" key={item.question}>
            <h3 style={{ margin: 0 }}>
              <button type="button" className="accordion__trigger" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpenIndex(isOpen ? -1 : index)}>
                {item.question}
                <ChevronDown size={20} aria-hidden="true" />
              </button>
            </h3>
            {isOpen && <div className="accordion__panel" id={panelId} role="region">{item.answer}</div>}
          </div>
        );
      })}
    </div>
  );
}

// Builds a page list like 1 … 4 5 6 … 10
function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('…');
    result.push(p);
  });
  return result;
}

export function Pagination({ page, totalPages, total, pageSize, onChange }) {
  if (totalPages <= 1) return total ? <p className="pagination text-xs">Showing all {total} results</p> : null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>Showing {from}–{to} of {total}</span>
      <div className="pagination__pages">
        <button type="button" className="page-btn" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {pageList(page, totalPages).map((p, i) => (p === '…'
          ? <span key={`gap-${i}`} className="page-btn" aria-hidden="true" style={{ border: 0, background: 'none' }}>…</span>
          : <button key={p} type="button" className="page-btn" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)} aria-label={`Page ${p}`}>{p}</button>))}
        <button type="button" className="page-btn" onClick={() => onChange(page + 1)} disabled={page === totalPages} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}

// items: [{ label, to? }]
export function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link to="/" aria-label="Home"><Home aria-hidden="true" /></Link></li>
        {items.map((item, i) => (
          <li key={item.label}>
            <ChevronRight aria-hidden="true" />
            {item.to && i < items.length - 1 ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Every page: title (also sets the browser tab title), description, breadcrumbs, actions
export function PageHeader({ title, description, breadcrumbs, actions }) {
  useDocumentTitle(title);
  return (
    <>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <header className="page-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="page-header__actions">{actions}</div>}
      </header>
    </>
  );
}
